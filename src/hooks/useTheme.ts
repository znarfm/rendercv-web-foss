import { useState, useEffect } from "react";
import {
  THEME_STORAGE_KEY,
  parseThemeMode,
  resolveEffectiveTheme,
  type ThemeMode,
} from "@/utils/themeAndZoom";

const THEME_COLORS = {
  light: "#ffffff",
  dark: "#121214",
} as const;

function applyThemeToDocument(theme: "light" | "dark"): void {
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
}

function readThemeStorage(): string | null {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeThemeStorage(value: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, value);
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export function applyInitialTheme(): void {
  const themeMode = parseThemeMode(readThemeStorage());
  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyThemeToDocument(resolveEffectiveTheme(themeMode, systemPrefersDark));
}

export function useTheme() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => parseThemeMode(readThemeStorage()));

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const effectiveTheme = resolveEffectiveTheme(themeMode, systemPrefersDark);

  useEffect(() => {
    applyThemeToDocument(effectiveTheme);
    writeThemeStorage(themeMode);
  }, [themeMode, effectiveTheme]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return { themeMode, effectiveTheme, setThemeMode };
}
