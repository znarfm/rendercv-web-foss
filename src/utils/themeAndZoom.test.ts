// @ts-ignore
import { describe, it, expect } from "bun:test";
import { getNextTheme, resolveEffectiveTheme, getNextZoom, getPrevZoom } from "./themeAndZoom";

describe("theme and zoom utilities", () => {
  it("cycles themes correctly: system -> light -> dark -> system", () => {
    expect(getNextTheme("system")).toBe("light");
    expect(getNextTheme("light")).toBe("dark");
    expect(getNextTheme("dark")).toBe("system");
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
