import { describe, it, expect } from "vite-plus/test";
import { detectEntryType, createDefaultEntry, formatSectionTitle } from "./sectionTypes";

describe("sectionTypes", () => {
  it("detects all 9 RenderCV v2.8 entry types", () => {
    expect(detectEntryType(["Hello"])).toBe("text");
    expect(detectEntryType([{ company: "Acme", position: "SWE" }])).toBe("experience");
    expect(detectEntryType([{ institution: "MIT", area: "CS" }])).toBe("education");
    expect(detectEntryType([{ title: "Paper", authors: ["Me"] }])).toBe("publication");
    expect(detectEntryType([{ name: "Proj" }])).toBe("normal");
    expect(detectEntryType([{ label: "Lang", details: "TS" }])).toBe("one_line");
    expect(detectEntryType([{ bullet: "Win" }])).toBe("bullet");
    expect(detectEntryType([{ number: "Item 1" }])).toBe("numbered");
    expect(detectEntryType([{ reversed_number: "Talk 1" }])).toBe("reversed_numbered");
  });

  it("defaults empty arrays to text", () => {
    expect(detectEntryType([])).toBe("text");
  });

  it("createDefaultEntry round-trips through detectEntryType", () => {
    const types = [
      "experience",
      "education",
      "publication",
      "normal",
      "one_line",
      "bullet",
      "numbered",
      "reversed_numbered",
      "text",
    ] as const;
    for (const type of types) {
      expect(detectEntryType([createDefaultEntry(type)])).toBe(type);
    }
  });

  it("formats snake_case section keys like RenderCV", () => {
    expect(formatSectionTitle("work_experience")).toBe("Work Experience");
    expect(formatSectionTitle("Welcome to RenderCV")).toBe("Welcome to RenderCV");
  });
});
