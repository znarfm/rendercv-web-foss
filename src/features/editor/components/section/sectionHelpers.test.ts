import { describe, expect, it } from "vite-plus/test";
import { getEntrySummary, getEntryTypeField, parseLines, strList } from "./sectionHelpers";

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
});
