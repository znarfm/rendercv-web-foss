export type ThemeMode = "system" | "light" | "dark";

export const ZOOM_STEPS = [50, 75, 90, 100, 110, 125, 150, 200];

export function getNextTheme(current: ThemeMode): ThemeMode {
  if (current === "system") return "light";
  if (current === "light") return "dark";
  return "system";
}

export function resolveEffectiveTheme(mode: ThemeMode, systemPrefersDark: boolean): "light" | "dark" {
  if (mode === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return mode;
}

export function getNextZoom(current: number): number {
  const next = ZOOM_STEPS.find((s) => s > current);
  return next !== undefined ? next : current;
}

export function getPrevZoom(current: number): number {
  const prev = [...ZOOM_STEPS].reverse().find((s) => s < current);
  return prev !== undefined ? prev : current;
}
