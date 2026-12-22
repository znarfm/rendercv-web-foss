import { useState, useEffect, useCallback } from "react";
import {
  type ThemeMode,
  getNextTheme,
  resolveEffectiveTheme,
} from "../utils/themeAndZoom";

const THEME_STORAGE_KEY = "rendercv_theme_mode";

export function useTheme() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    return (localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode) || "system";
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

  const cycleTheme = useCallback(() => {
    setThemeMode((prev) => getNextTheme(prev));
  }, []);

  return { themeMode, effectiveTheme, cycleTheme };
}
