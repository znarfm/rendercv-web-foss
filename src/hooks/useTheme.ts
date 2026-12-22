import { useState, useEffect } from "react";
import { type ThemeMode, resolveEffectiveTheme } from "../utils/themeAndZoom";

const THEME_STORAGE_KEY = "rendercv_theme_mode";

export function useTheme() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored;
    }
    return "system";
  });

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const effectiveTheme = resolveEffectiveTheme(themeMode, systemPrefersDark);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", effectiveTheme);
    localStorage.setItem(THEME_STORAGE_KEY, themeMode);
  }, [themeMode, effectiveTheme]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return { themeMode, effectiveTheme, setThemeMode };
}
