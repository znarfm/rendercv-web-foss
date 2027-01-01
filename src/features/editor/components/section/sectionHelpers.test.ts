import { describe, expect, it } from "vite-plus/test";
import { forAll } from "@/test/property";
import {
  UNSAFE_SECTION_KEYS,
  cloneEntry,
  getEntrySummary,
  getEntryTypeField,
  parseLines,
  remapOpenEntriesOnDuplicate,
  remapOpenEntriesOnRemove,
  remapOpenEntriesOnReorder,
  renameRecordKey,
  strList,
  validateSectionRename,
} from "./sectionHelpers";

describe("sectionHelpers", () => {
  describe("parseLines", () => {
    it("splits newlines and drops blank lines", () => {
      expect(parseLines("line 1\n\n  \nline 2\n")).toEqual(["line 1", "line 2"]);
      expect(parseLines("")).toEqual([]);
      expect(parseLines("   \n\t\n")).toEqual([]);
    });
  });

  describe("strList", () => {
    it("converts arrays of strings/numbers and falls back to empty strings", () => {
      expect(strList(["a", 42, null, undefined, {}])).toEqual(["a", "42", "", "", ""]);
    });

    it("returns empty array for non-array input", () => {
      expect(strList("not-array")).toEqual([]);
      expect(strList(null)).toEqual([]);
      expect(strList(undefined)).toEqual([]);
    });
  });

  describe("getEntryTypeField", () => {
    it("maps list entry types to their field names", () => {
      expect(getEntryTypeField("bullet")).toBe("bullet");
      expect(getEntryTypeField("numbered")).toBe("number");
      expect(getEntryTypeField("reversed_numbered")).toBe("reversed_number");
    });
  });

  describe("getEntrySummary", () => {
    it("summarizes text entries and truncates past 48 chars", () => {
      expect(getEntrySummary("text", "Short summary", 0)).toBe("Short summary");
      expect(getEntrySummary("text", "   ", 1)).toBe("Entry 2");
      const long = "a".repeat(60);
      expect(getEntrySummary("text", long, 0)).toBe(`${"a".repeat(48)}...`);
    });

    it("summarizes bullet, numbered, and reversed_numbered entries", () => {
      expect(getEntrySummary("bullet", { bullet: "Did thing" }, 0)).toBe("Did thing");
      expect(getEntrySummary("numbered", { number: "First" }, 0)).toBe("First");
      expect(getEntrySummary("reversed_numbered", { reversed_number: "Latest" }, 0)).toBe("Latest");
      expect(getEntrySummary("bullet", {}, 2)).toBe("Entry 3");
    });

    it("summarizes one_line entries", () => {
      expect(getEntrySummary("one_line", { label: "Languages", details: "TS, Py" }, 0)).toBe(
        "Languages: TS, Py",
      );
      expect(getEntrySummary("one_line", { label: "Languages" }, 0)).toBe("Languages");
      expect(getEntrySummary("one_line", { details: "TS, Py" }, 0)).toBe("TS, Py");
      expect(getEntrySummary("one_line", {}, 0)).toBe("Entry 1");
    });

    it("summarizes publication entries", () => {
      expect(getEntrySummary("publication", { title: "Paper" }, 0)).toBe("Paper");
      expect(getEntrySummary("publication", {}, 3)).toBe("Entry 4");
    });

    it("summarizes experience entries", () => {
      expect(getEntrySummary("experience", { company: "Acme", position: "SWE" }, 0)).toBe(
        "SWE — Acme",
      );
      expect(getEntrySummary("experience", { company: "Acme" }, 0)).toBe("Acme");
      expect(getEntrySummary("experience", { position: "SWE" }, 0)).toBe("SWE");
      expect(getEntrySummary("experience", {}, 0)).toBe("Entry 1");
    });

    it("summarizes education entries", () => {
      expect(
        getEntrySummary("education", { institution: "MIT", degree: "BS", area: "CS" }, 0),
      ).toBe("MIT — BS in CS");
      expect(getEntrySummary("education", { institution: "MIT", degree: "MS" }, 0)).toBe(
        "MIT — MS",
      );
      expect(getEntrySummary("education", { area: "CS" }, 0)).toBe("CS");
      expect(getEntrySummary("education", { institution: "MIT" }, 0)).toBe("MIT");
      expect(getEntrySummary("education", {}, 0)).toBe("Entry 1");
    });

    it("summarizes normal entries and handles non-object items", () => {
      expect(getEntrySummary("normal", { name: "Project" }, 0)).toBe("Project");
      expect(getEntrySummary("normal", null, 4)).toBe("Entry 5");
    });
  });

  describe("validateSectionRename", () => {
    it("rejects empty, reserved, and duplicate names", () => {
      expect(validateSectionRename("   ", "experience", ["experience", "education"])).toBeTruthy();
      expect(validateSectionRename("__proto__", "experience", ["experience"])).toBeTruthy();
      expect(validateSectionRename("constructor", "experience", ["experience"])).toBeTruthy();
      expect(validateSectionRename("prototype", "experience", ["experience"])).toBeTruthy();
      expect(
        validateSectionRename("education", "experience", ["experience", "education"]),
      ).toBeTruthy();
    });

    it("allows renaming to current name or a new unique name", () => {
      expect(validateSectionRename("experience", "experience", ["experience"])).toBeNull();
      expect(
        validateSectionRename("  work  ", "experience", ["experience", "education"]),
      ).toBeNull();
    });
  });

  describe("renameRecordKey", () => {
    it("renames key in place while preserving order", () => {
      const input = { a: 1, b: 2, c: 3 };
      const next = renameRecordKey(input, "b", "beta");
      expect(Object.keys(next)).toEqual(["a", "beta", "c"]);
      expect(next).toEqual({ a: 1, beta: 2, c: 3 });
    });

    it("returns original record for no-op, missing, or unsafe keys", () => {
      const input = { a: 1 };
      expect(renameRecordKey(input, "a", "a")).toBe(input);
      expect(renameRecordKey(input, "missing", "b")).toBe(input);
      expect(renameRecordKey(input, "a", "__proto__")).toBe(input);
    });
  });

  describe("cloneEntry", () => {
    it("deep-clones nested objects and arrays", () => {
      const original = { company: "Acme", highlights: ["Shipped v1"] };
      const copy = cloneEntry(original);
      copy.highlights.push("Shipped v2");
      expect(original.highlights).toEqual(["Shipped v1"]);
      expect(copy.highlights).toEqual(["Shipped v1", "Shipped v2"]);
    });
  });

  describe("remapOpenEntriesOnReorder", () => {
    it("tracks moved entry when dragging down", () => {
      expect(remapOpenEntriesOnReorder(["0", "2"], 0, 2)).toEqual(["2", "1"]);
      expect(remapOpenEntriesOnReorder(["1"], 0, 2)).toEqual(["0"]);
      expect(remapOpenEntriesOnReorder(["3"], 0, 2)).toEqual(["3"]);
    });

    it("tracks moved entry when dragging up", () => {
      expect(remapOpenEntriesOnReorder(["2", "0"], 2, 0)).toEqual(["0", "1"]);
      expect(remapOpenEntriesOnReorder(["1"], 2, 0)).toEqual(["2"]);
    });

    it("no-ops when fromIndex equals toIndex", () => {
      expect(remapOpenEntriesOnReorder(["0", "2"], 1, 1)).toEqual(["0", "2"]);
    });
  });

  describe("remapOpenEntriesOnRemove", () => {
    it("drops removed index and shifts subsequent indices down", () => {
      expect(remapOpenEntriesOnRemove(["0", "1", "3"], 1)).toEqual(["0", "2"]);
      expect(remapOpenEntriesOnRemove(["0", "2"], 0)).toEqual(["1"]);
    });
  });

  describe("remapOpenEntriesOnDuplicate", () => {
    it("shifts indices after source up and opens the duplicated entry", () => {
      expect(remapOpenEntriesOnDuplicate(["0", "2"], 0)).toEqual(["0", "3", "1"]);
      expect(remapOpenEntriesOnDuplicate(["2"], 0)).toEqual(["3", "1"]);
    });
  });

  describe("properties", () => {
    it("always rejects unsafe prototype keys, blank names, and duplicates", () => {
      forAll(
        80,
        (rng) => ({
          existing: rng.array(() => `sec_${rng.int(0, 6)}`, 1, 6),
          unsafe: rng.pick([...UNSAFE_SECTION_KEYS]),
          spaces: " ".repeat(rng.int(0, 5)),
        }),
        ({ existing, unsafe, spaces }) => {
          const current = existing[0];
          expect(validateSectionRename(unsafe, current, existing)).toBeTruthy();
          expect(validateSectionRename(`${spaces}`, current, existing)).toBeTruthy();
          const other = existing.find((k) => k !== current);
          expect(other ? validateSectionRename(other, current, existing) : "ok").toBeTruthy();
          expect(validateSectionRename(current, current, existing)).toBeNull();
        },
      );
    });

    it("renameRecordKey preserves entry count, untouched values, and Object.prototype", () => {
      forAll(
        80,
        (rng) => {
          const keys = [...new Set(rng.array(() => `k_${rng.int(0, 12)}`, 1, 8))];
          const record: Record<string, number> = {};
          keys.forEach((k, i) => {
            record[k] = i;
          });
          return {
            record,
            from: rng.pick(keys),
            to: rng.bool(0.2) ? rng.pick([...UNSAFE_SECTION_KEYS]) : `renamed_${rng.int(0, 99)}`,
          };
        },
        ({ record, from, to }) => {
          const next = renameRecordKey(record, from, to);
          expect(Object.keys(next)).toHaveLength(Object.keys(record).length);
          expect(Object.hasOwn(Object.prototype, "polluted")).toBe(false);
          const unsafeRename = UNSAFE_SECTION_KEYS.has(to);
          const canRename = !unsafeRename && !Object.hasOwn(record, to);
          expect(!unsafeRename || next === record).toBe(true);
          expect(!canRename || next[to] === record[from]).toBe(true);
          const untouchedMatch =
            !canRename || Object.entries(record).every(([k, v]) => k === from || next[k] === v);
          expect(untouchedMatch).toBe(true);
        },
      );
    });

    it("remapping open entries preserves bijection and bounds invariants", () => {
      forAll(
        100,
        (rng) => {
          const n = rng.int(2, 12);
          const open = [...new Set(rng.array(() => String(rng.int(0, n - 1)), 0, n))];
          return {
            n,
            open,
            fromIdx: rng.int(0, n - 1),
            toIdx: rng.int(0, n - 1),
            targetIdx: rng.int(0, n - 1),
          };
        },
        ({ n, open, fromIdx, toIdx, targetIdx }) => {
          const reordered = remapOpenEntriesOnReorder(open, fromIdx, toIdx);
          expect(reordered).toHaveLength(open.length);
          expect(new Set(reordered).size).toBe(open.length);
          for (const idx of reordered) {
            expect(Number(idx)).toBeGreaterThanOrEqual(0);
            expect(Number(idx)).toBeLessThan(n);
          }
          expect(!open.includes(String(fromIdx)) || reordered.includes(String(toIdx))).toBe(true);

          const removed = remapOpenEntriesOnRemove(open, targetIdx);
          expect(removed).not.toContain(String(n - 1));
          expect(removed.length).toBe(
            open.includes(String(targetIdx)) ? open.length - 1 : open.length,
          );
          for (const idx of removed) {
            expect(Number(idx)).toBeGreaterThanOrEqual(0);
            expect(Number(idx)).toBeLessThan(n - 1);
          }

          const duplicated = remapOpenEntriesOnDuplicate(open, targetIdx);
          expect(duplicated).toContain(String(targetIdx + 1));
          for (const idx of duplicated) {
            expect(Number(idx)).toBeGreaterThanOrEqual(0);
            expect(Number(idx)).toBeLessThanOrEqual(n);
          }
        },
      );
    });
  });
});
