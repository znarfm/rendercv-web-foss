import { describe, expect, it } from "vite-plus/test";
import { forAll } from "@/test/property";
import { patchDesignPath, type DesignRecord } from "./designPatch";

describe("patchDesignPath properties", () => {
  it("never throws, never mutates input, and applies patch at any path despite non-plain intermediates", () => {
    const keys = ["page", "colors", "typography", "header", "entries", "theme", "size"];
    const nonPlainValues = [null, undefined, "shorthand", 42, true, ["a", "b"]];

    forAll(
      120,
      (rng) => ({
        rootIsPlain: rng.bool(0.75),
        rootNonPlain: rng.pick(nonPlainValues),
        path: rng.array(() => rng.pick(keys), 0, 4),
        patchKey: rng.pick(["color", "font_family", "size", "top_margin"]),
        patchVal: rng.pick(["red", 12, true, "1in"]),
        intermediate: rng.pick([...nonPlainValues, { existing: "keep" }]),
      }),
      ({ rootIsPlain, rootNonPlain, path, patchKey, patchVal, intermediate }) => {
        const original: DesignRecord = rootIsPlain
          ? path.length > 0
            ? { [path[0]]: intermediate, untouched: "ok" }
            : { untouched: "ok" }
          : (rootNonPlain as unknown as DesignRecord);
        const snapshot = rootIsPlain ? structuredClone(original) : original;

        const next = patchDesignPath(original, path, { [patchKey]: patchVal });

        // Input must not be mutated
        expect(!rootIsPlain || JSON.stringify(original) === JSON.stringify(snapshot)).toBe(true);
        expect(!rootIsPlain || next.untouched === "ok").toBe(true);

        // Walk path to verify patch landed cleanly
        let cursor: unknown = next;
        for (const segment of path) {
          expect(cursor).toBeTruthy();
          expect(typeof cursor).toBe("object");
          expect(Array.isArray(cursor)).toBe(false);
          cursor = (cursor as DesignRecord)[segment];
        }
        expect((cursor as DesignRecord)[patchKey]).toBe(patchVal);
      },
    );
  });
});
