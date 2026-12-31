interface ParsedDimension {
  value: string;
  unit: string;
}

export const VALID_UNITS = ["in", "cm", "pt", "em"] as const;

export function parseDimension(dimStr?: string): ParsedDimension {
  if (!dimStr || typeof dimStr !== "string") {
    return { value: "0", unit: "in" };
  }
  const match = dimStr.trim().match(/^(-?(?:\d+\.?\d*|\.\d+))\s*([a-zA-Z]+)?$/);
  if (!match) {
    return { value: "0", unit: "in" };
  }
  return {
    value: match[1] || "0",
    unit: match[2] || "in",
  };
}

export function formatDimension(value: string | number, unit: string = "in"): string {
  const cleanVal = value === "" || value === null || value === undefined ? "0" : String(value);
  return `${cleanVal}${unit}`;
}

export function rgbToHex(rgbStr: string): string {
  if (!rgbStr || typeof rgbStr !== "string") return "#000000";
  const trimmed = rgbStr.trim();
  const hexMatch = trimmed.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (hexMatch) {
    const raw = hexMatch[1];
    const full =
      raw.length === 3
        ? raw
            .split("")
            .map((c) => c + c)
            .join("")
        : raw;
    return `#${full.toLowerCase()}`;
  }
  const match = trimmed.match(/rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/i);
  if (!match) return "#000000";
  const r = Math.min(255, Math.max(0, parseInt(match[1], 10)));
  const g = Math.min(255, Math.max(0, parseInt(match[2], 10)));
  const b = Math.min(255, Math.max(0, parseInt(match[3], 10)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function hexToRgb(hexStr: string): string {
  if (!hexStr || typeof hexStr !== "string") return "rgb(0, 0, 0)";
  const clean = hexStr.replace(/^#/, "");
  if (clean.length !== 6 && clean.length !== 3) return "rgb(0, 0, 0)";
  const fullHex =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(fullHex, 16);
  if (Number.isNaN(num)) return "rgb(0, 0, 0)";
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgb(${r}, ${g}, ${b})`;
}
