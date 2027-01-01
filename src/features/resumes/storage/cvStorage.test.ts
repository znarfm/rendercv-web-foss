import { describe, it, expect, vi } from "vite-plus/test";
import { forAll } from "@/test/property";
import {
  type ResumeRecord,
  createResumeRecord,
  duplicateResumeRecord,
  renameResumeRecord,
  deleteResumeRecord,
  loadStoredResumes,
  saveStoredResumes,
  getStoredActiveId,
  setStoredActiveId,
} from "./cvStorage";

const SAMPLE_YAML_A = `cv:
  name: Alice
design:
  theme: classic
`;

const SAMPLE_YAML_B = `cv:
  name: Bob
design:
  theme: moderncv
`;

describe("cvStorage seam", () => {
  it("creates a new resume record with unique id", () => {
    const record = createResumeRecord("New CV", SAMPLE_YAML_A);
    expect(record.id).toBeDefined();
    expect(record.title).toBe("New CV");
    expect(record.yaml).toBe(SAMPLE_YAML_A);
  });

  it("duplicates a resume with cloned yaml and title copy", () => {
    const initial: ResumeRecord[] = [
      { id: "1", title: "Original CV", yaml: SAMPLE_YAML_A, updatedAt: "2026-01-01" },
    ];
    const { updated, newId } = duplicateResumeRecord(initial, "1", SAMPLE_YAML_B);
    expect(updated.length).toBe(2);
    const duplicated = updated.find((r) => r.id === newId);
    expect(duplicated).toBeDefined();
    expect(duplicated?.title).toBe("Original CV (Copy)");
    expect(duplicated?.yaml).toBe(SAMPLE_YAML_A);
  });

  it("renames targeted resume cleanly without touching others", () => {
    const list: ResumeRecord[] = [
      { id: "1", title: "SWE", yaml: SAMPLE_YAML_A, updatedAt: "2026-01-01" },
      { id: "2", title: "DevOps", yaml: SAMPLE_YAML_B, updatedAt: "2026-01-01" },
    ];
    const updated = renameResumeRecord(list, "1", "Senior SWE");
    expect(updated.find((r) => r.id === "1")?.title).toBe("Senior SWE");
    expect(updated.find((r) => r.id === "2")?.title).toBe("DevOps");

    // Reverting or trimming check
    const trimmed = renameResumeRecord(list, "1", "   ");
    expect(trimmed.find((r) => r.id === "1")?.title).toBe("Untitled Resume");
  });

  it("deletes targeted resume and selects next fallback id", () => {
    const list: ResumeRecord[] = [
      { id: "1", title: "A", yaml: SAMPLE_YAML_A, updatedAt: "2026-01-01" },
      { id: "2", title: "B", yaml: SAMPLE_YAML_B, updatedAt: "2026-01-01" },
    ];
    const { updated, nextActiveId } = deleteResumeRecord(list, "1", SAMPLE_YAML_B);
    expect(updated.length).toBe(1);
    expect(updated[0].id).toBe("2");
    expect(nextActiveId).toBe("2");
  });

  it("auto-seeds fresh starter CV when last remaining resume is deleted", () => {
    const list: ResumeRecord[] = [
      { id: "1", title: "Last One", yaml: SAMPLE_YAML_A, updatedAt: "2026-01-01" },
    ];
    const { updated, nextActiveId } = deleteResumeRecord(list, "1", SAMPLE_YAML_B);
    expect(updated.length).toBe(1);
    expect(updated[0].id).not.toBe("1");
    expect(updated[0].title).toBe("My Resume");
    expect(updated[0].yaml).toBe(SAMPLE_YAML_B);
    expect(nextActiveId).toBe(updated[0].id);
  });

  it("guards localStorage errors on read and write", () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
    });

    try {
      expect(loadStoredResumes()).toEqual([]);
      expect(saveStoredResumes([])).toBe(false);
      expect(getStoredActiveId()).toBeNull();
      expect(() => setStoredActiveId("abc")).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
      errSpy.mockRestore();
    }
  });

  it("filters malformed entries from localStorage payload", () => {
    const valid = { id: "1", title: "Valid", yaml: SAMPLE_YAML_A, updatedAt: "2026-01-01" };
    vi.stubGlobal("localStorage", {
      getItem: () => JSON.stringify([null, {}, { id: 123 }, valid]),
    });

    try {
      expect(loadStoredResumes()).toEqual([valid]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("filters arbitrary mixed arrays down to the exact valid ResumeRecord subset", () => {
    forAll(
      60,
      (rng) => {
        const items: unknown[] = [];
        const expected: ResumeRecord[] = [];
        const count = rng.int(1, 10);
        for (let i = 0; i < count; i += 1) {
          if (rng.bool(0.5)) {
            const valid: ResumeRecord = {
              id: `cv_${i}`,
              title: rng.string(10),
              yaml: SAMPLE_YAML_A,
              updatedAt: "2026-01-01",
            };
            items.push(valid);
            expected.push(valid);
          } else {
            items.push(
              rng.pick([
                null,
                undefined,
                "bad",
                42,
                [],
                { id: "", title: "NoId", yaml: "", updatedAt: "" },
                { id: 123, title: "BadId", yaml: "", updatedAt: "" },
                { id: `bad_${i}`, title: "NoYaml" },
              ]),
            );
          }
        }
        return { items, expected };
      },
      ({ items, expected }) => {
        vi.stubGlobal("localStorage", {
          getItem: () => JSON.stringify(items),
        });
        try {
          expect(loadStoredResumes()).toEqual(expected);
        } finally {
          vi.unstubAllGlobals();
        }
      },
    );
  });
});
