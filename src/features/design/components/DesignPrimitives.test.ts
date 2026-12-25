import { describe, it, expect } from "vite-plus/test";
import {
  BULLET_OPTIONS,
  SECTION_TITLE_STYLES,
  TYPOGRAPHY_TOGGLE_FIELDS,
  formatFieldLabel,
} from "@/features/design/constants";

describe("DesignPrimitives", () => {
  it("formats snake_case typography field labels", () => {
    expect(formatFieldLabel("name")).toBe("Name");
    expect(formatFieldLabel("section_titles")).toBe("Section Titles");
    expect(formatFieldLabel("headline")).toBe("Headline");
  });

  it("defines unique bullet glyphs and section title style IDs", () => {
    const glyphs = BULLET_OPTIONS.map((b) => b.glyph);
    expect(new Set(glyphs).size).toBe(glyphs.length);

    const styleIds = SECTION_TITLE_STYLES.map((s) => s.id);
    expect(new Set(styleIds).size).toBe(styleIds.length);
  });

  it("lists expected typography toggle fields", () => {
    expect(TYPOGRAPHY_TOGGLE_FIELDS).toEqual(["name", "headline", "connections", "section_titles"]);
  });
});
