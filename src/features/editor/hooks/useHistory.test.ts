import { describe, expect, it } from "vite-plus/test";
import { forAll } from "@/test/property";
import type { RenderCVFormModel } from "@/features/editor/utils/yamlAdapter";
import { applyPushHistory, HISTORY_COALESCE_WINDOW_MS, type HistoryState } from "./useHistory";

const makeModel = (name: string): RenderCVFormModel => ({
  cv: { name },
  design: { theme: "classic" },
});

describe("applyPushHistory", () => {
  it("exports a 600ms coalescing window", () => {
    expect(HISTORY_COALESCE_WINDOW_MS).toBe(600);
  });

  it("keeps the earliest snapshot when coalescing rapid pushes", () => {
    const s0 = makeModel("A");
    const s1 = makeModel("AB");
    const initial: HistoryState = { resumeId: "r1", past: [], future: [makeModel("future")] };

    const afterFirst = applyPushHistory(initial, "r1", s0, false);
    expect(afterFirst.past).toEqual([s0]);
    expect(afterFirst.future).toEqual([]);

    const afterSecond = applyPushHistory(afterFirst, "r1", s1, true);
    expect(afterSecond.past).toEqual([s0]);
    expect(afterSecond.future).toEqual([]);
  });

  it("clears future even when coalescing", () => {
    const s0 = makeModel("A");
    const s1 = makeModel("AB");
    const state: HistoryState = { resumeId: "r1", past: [s0], future: [makeModel("redo")] };

    const next = applyPushHistory(state, "r1", s1, true);
    expect(next.past).toEqual([s0]);
    expect(next.future).toEqual([]);
  });

  it("appends a new snapshot when not coalescing", () => {
    const s0 = makeModel("A");
    const s1 = makeModel("AB");
    const state: HistoryState = { resumeId: "r1", past: [s0], future: [] };

    const next = applyPushHistory(state, "r1", s1, false);
    expect(next.past).toEqual([s0, s1]);
  });

  it("resets history when resumeId switches", () => {
    const s0 = makeModel("Other");
    const s1 = makeModel("New");
    const state: HistoryState = { resumeId: "r1", past: [s0], future: [makeModel("redo")] };

    const next = applyPushHistory(state, "r2", s1, true);
    expect(next).toEqual({ resumeId: "r2", past: [s1], future: [] });
  });

  it("caps past history at 50 entries", () => {
    let state: HistoryState = { resumeId: "r1", past: [], future: [] };
    for (let i = 0; i < 60; i++) {
      state = applyPushHistory(state, "r1", makeModel(`Name ${i}`), false);
    }
    expect(state.past).toHaveLength(50);
    expect(state.past[0].cv.name).toBe("Name 10");
    expect(state.past[49].cv.name).toBe("Name 59");
  });

  it("maintains cap, future-clearing, resume isolation, and coalesce invariants across arbitrary push sequences", () => {
    const ids = ["r1", "r2", "r3"] as const;
    forAll(
      60,
      (rng) =>
        rng.array(
          () => ({
            resumeId: rng.pick(ids),
            name: rng.string(12),
            coalesce: rng.bool(0.4),
          }),
          1,
          80,
        ),
      (ops) => {
        let state: HistoryState = {
          resumeId: "r1",
          past: [],
          future: [makeModel("stale")],
        };
        for (const op of ops) {
          const prev = state;
          const snap = makeModel(op.name);
          state = applyPushHistory(prev, op.resumeId, snap, op.coalesce);

          expect(state.resumeId).toBe(op.resumeId);
          expect(state.future).toEqual([]);
          expect(state.past.length).toBeLessThanOrEqual(50);

          const switched = prev.resumeId !== op.resumeId;
          const coalesced = !switched && op.coalesce && prev.past.length > 0;
          const expectedPast = switched
            ? [snap]
            : coalesced
              ? prev.past
              : [...prev.past.slice(-49), snap];
          expect(state.past).toEqual(expectedPast);
        }
      },
    );
  });
});
