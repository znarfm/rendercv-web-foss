import { describe, it, expect } from "vite-plus/test";
import { FONT_OPTIONS } from "./options";
import {
  FONT_AWESOME_FONT_URLS,
  FONT_FILES,
  FONT_PREVIEW_URLS,
  RENDERCV_FONTS_CDN_PREFIX,
  extractFontFamiliesFromTypst,
  getPreviewFontFamily,
} from "./fonts";

describe("fonts config", () => {
  it("covers every font in FONT_OPTIONS for both compiler and preview", () => {
    for (const option of FONT_OPTIONS) {
      expect(FONT_FILES).toHaveProperty(option.value);
      expect(FONT_PREVIEW_URLS).toHaveProperty(option.value);
      expect(FONT_PREVIEW_URLS[option.value]).toMatch(/^https:\/\//);
    }
  });

  it("uses pinned jsDelivr rendercv-fonts URLs for extra and Font Awesome fonts", () => {
    expect(FONT_AWESOME_FONT_URLS).toHaveLength(3);
    for (const url of FONT_AWESOME_FONT_URLS) {
      expect(url.startsWith(RENDERCV_FONTS_CDN_PREFIX)).toBe(true);
      expect(url).toMatch(/\.otf$/);
    }
    for (const files of Object.values(FONT_FILES)) {
      for (const url of files) {
        expect(url.startsWith(RENDERCV_FONTS_CDN_PREFIX)).toBe(true);
        expect(url).toMatch(/\.(ttf|otf)$/);
      }
    }
  });

  it("extracts known CDN font families from Typst source", () => {
    const typst = `
      #set text(
        font: ("Source Sans 3", "Font Awesome 7 Free"),
        size: 10pt,
      )
      #let heading_style = text(font: "XCharter")[Hello]
      #let built_in = text(font: "New Computer Modern")[Math]
      #let dup = text(font: "source sans 3")[Again]
      #let unknown = text(font: "Totally Fake Font")[Nope]
    `;
    expect(extractFontFamiliesFromTypst(typst)).toEqual(["Source Sans 3", "XCharter"]);
  });

  it("returns empty array when no known CDN fonts appear", () => {
    expect(extractFontFamiliesFromTypst("")).toEqual([]);
    expect(extractFontFamiliesFromTypst('#set text(font: "New Computer Modern")')).toEqual([]);
  });

  it("formats preview font-family stack with UI fallback", () => {
    expect(getPreviewFontFamily("EB Garamond")).toBe('"EB Garamond", var(--font-sans)');
  });
});
