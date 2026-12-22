import { describe, it, expect } from "vite-plus/test";
import { parseThemeMode, resolveEffectiveTheme, getNextZoom, getPrevZoom } from "./themeAndZoom";

describe("theme and zoom utilities", () => {
  it("parses stored theme mode with system fallback", () => {
    expect(parseThemeMode("light")).toBe("light");
    expect(parseThemeMode("dark")).toBe("dark");
    expect(parseThemeMode("system")).toBe("system");
    expect(parseThemeMode(null)).toBe("system");
    expect(parseThemeMode("invalid")).toBe("system");
  });

  it("resolves system theme based on prefers-color-scheme", () => {
    expect(resolveEffectiveTheme("light", false)).toBe("light");
    expect(resolveEffectiveTheme("dark", false)).toBe("dark");
    expect(resolveEffectiveTheme("system", true)).toBe("dark");
    expect(resolveEffectiveTheme("system", false)).toBe("light");
  });

  it("steps zoom up and down within bounds", () => {
    expect(getNextZoom(100)).toBe(110);
    expect(getNextZoom(200)).toBe(200);
    expect(getPrevZoom(100)).toBe(90);
    expect(getPrevZoom(50)).toBe(50);
  });
});
