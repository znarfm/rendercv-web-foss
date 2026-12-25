import { describe, expect, it } from "vite-plus/test";
import { THEME_OPTIONS } from "@/config/options";
import {
  THEME_DEFAULTS,
  getFontFamilyValue,
  getThemeDefaults,
  hasDesignOverrides,
} from "./themeDefaults";

describe("themeDefaults", () => {
  it("defines defaults for every theme option", () => {
    for (const option of THEME_OPTIONS) {
      expect(THEME_DEFAULTS[option.value]).toBeDefined();
    }
  });

  it("returns distinct font and color defaults across themes", () => {
    expect(getThemeDefaults("classic").typography.font_family.body).toBe("Source Sans 3");
    expect(getThemeDefaults("classic").colors.name).toBe("rgb(0, 79, 144)");

    expect(getThemeDefaults("harvard").typography.font_family.body).toBe("XCharter");
    expect(getThemeDefaults("harvard").section_titles.type).toBe(
      "centered_with_centered_partial_line",
    );

    expect(getThemeDefaults("ember").typography.font_family.body).toBe("Ubuntu");
    expect(getThemeDefaults("ember").typography.font_family.name).toBe("Gentium Book Plus");
    expect(getThemeDefaults("ember").colors.name).toBe("rgb(155, 35, 25)");

    expect(getThemeDefaults("ink").typography.font_family.body).toBe("EB Garamond");
    expect(getThemeDefaults("opal").typography.font_family.body).toBe("Lato");
    expect(getThemeDefaults("sb2nov").typography.font_family.body).toBe("New Computer Modern");
    expect(getThemeDefaults("moderncv").typography.font_family.body).toBe("Fontin");
  });

  it("falls back to classic for unknown themes", () => {
    expect(getThemeDefaults("custom-unknown")).toBe(THEME_DEFAULTS.classic);
    expect(getThemeDefaults(undefined)).toBe(THEME_DEFAULTS.classic);
  });

  it("resolves font_family from shorthand string, object, or theme default", () => {
    const emberDefaults = getThemeDefaults("ember");
    expect(getFontFamilyValue({ theme: "ember" }, emberDefaults, "body")).toBe("Ubuntu");
    expect(getFontFamilyValue({ theme: "ember" }, emberDefaults, "name")).toBe("Gentium Book Plus");
    expect(
      getFontFamilyValue(
        { theme: "ember", typography: { font_family: "Lato" } },
        emberDefaults,
        "name",
      ),
    ).toBe("Lato");
    expect(
      getFontFamilyValue(
        { theme: "ember", typography: { font_family: { body: "Roboto" } } },
        emberDefaults,
        "body",
      ),
    ).toBe("Roboto");
    expect(
      getFontFamilyValue(
        { theme: "ember", typography: { font_family: { body: "Roboto" } } },
        emberDefaults,
        "name",
      ),
    ).toBe("Gentium Book Plus");
  });

  it("detects whether design contains overrides beyond theme", () => {
    expect(hasDesignOverrides({ theme: "classic" })).toBe(false);
    expect(hasDesignOverrides({ theme: "classic", colors: undefined })).toBe(false);
    expect(hasDesignOverrides({ theme: "classic", colors: { name: "rgb(0, 0, 0)" } })).toBe(true);
  });
});
