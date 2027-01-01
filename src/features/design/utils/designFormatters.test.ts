import { describe, expect, it } from "vite-plus/test";
import { forAll } from "@/test/property";
import { parseDimension, formatDimension, rgbToHex, hexToRgb } from "./designFormatters";

describe("designFormatters", () => {
  describe("dimension handling", () => {
    it("parses dimension string with spaces", () => {
      expect(parseDimension("0.4 in")).toEqual({ value: "0.4", unit: "in" });
      expect(parseDimension("3.5 cm")).toEqual({ value: "3.5", unit: "cm" });
      expect(parseDimension("10 pt")).toEqual({ value: "10", unit: "pt" });
      expect(parseDimension("0.6 em")).toEqual({ value: "0.6", unit: "em" });
    });

    it("parses dimension string without spaces", () => {
      expect(parseDimension("0.5in")).toEqual({ value: "0.5", unit: "in" });
      expect(parseDimension("12pt")).toEqual({ value: "12", unit: "pt" });
    });

    it("handles defaults on invalid or empty dimension", () => {
      expect(parseDimension("")).toEqual({ value: "0", unit: "in" });
      expect(parseDimension(undefined as unknown as string)).toEqual({ value: "0", unit: "in" });
      expect(parseDimension("abc")).toEqual({ value: "0", unit: "in" });
      expect(parseDimension(".")).toEqual({ value: "0", unit: "in" });
      expect(parseDimension("1.2.3in")).toEqual({ value: "0", unit: "in" });
      expect(parseDimension("-0.5em")).toEqual({ value: "-0.5", unit: "em" });
    });

    it("formats dimension cleanly", () => {
      expect(formatDimension("0.4", "in")).toBe("0.4in");
      expect(formatDimension(1.2, "em")).toBe("1.2em");
      expect(formatDimension("", "pt")).toBe("0pt");
    });
  });

  describe("color handling", () => {
    it("converts rgb() to hex", () => {
      expect(rgbToHex("rgb(0, 0, 0)")).toBe("#000000");
      expect(rgbToHex("rgb(255, 255, 255)")).toBe("#ffffff");
      expect(rgbToHex("rgb(128, 128, 128)")).toBe("#808080");
      expect(rgbToHex("rgb(34, 197, 94)")).toBe("#22c55e");
      expect(rgbToHex("#2563EB")).toBe("#2563eb");
      expect(rgbToHex("#0af")).toBe("#00aaff");
    });

    it("converts hex to rgb()", () => {
      expect(hexToRgb("#000000")).toBe("rgb(0, 0, 0)");
      expect(hexToRgb("#ffffff")).toBe("rgb(255, 255, 255)");
      expect(hexToRgb("#808080")).toBe("rgb(128, 128, 128)");
      expect(hexToRgb("#22c55e")).toBe("rgb(34, 197, 94)");
    });

    it("falls back gracefully on malformed colors", () => {
      expect(rgbToHex("invalid")).toBe("#000000");
      expect(hexToRgb("invalid")).toBe("rgb(0, 0, 0)");
    });
  });

  describe("properties", () => {
    it("round-trips formatDimension and parseDimension for finite numbers and units", () => {
      const units = ["in", "cm", "mm", "pt", "em", "rem", "px"] as const;
      forAll(
        100,
        (rng) => ({
          num: rng.int(-500, 500) / 10,
          unit: rng.pick(units),
        }),
        ({ num, unit }) => {
          const formatted = formatDimension(num, unit);
          const parsed = parseDimension(formatted);
          expect(parsed.unit).toBe(unit);
          expect(Number(parsed.value)).toBeCloseTo(num, 5);
        },
      );
    });

    it("rejects dot-only and multi-dot malformed dimensions", () => {
      forAll(
        80,
        (rng) => {
          const parts = rng.array(() => String(rng.int(0, 99)), 3, 5);
          return rng.bool(0.25)
            ? `${rng.pick([".", "..", "-."])}${rng.pick(["in", "pt", ""])}`
            : `${parts.join(".")}in`;
        },
        (malformed) => {
          expect(parseDimension(malformed)).toEqual({ value: "0", unit: "in" });
        },
      );
    });

    it("round-trips rgbToHex and hexToRgb for all RGB triples and expands 3-digit hex", () => {
      forAll(
        120,
        (rng) => ({ r: rng.int(0, 255), g: rng.int(0, 255), b: rng.int(0, 255) }),
        ({ r, g, b }) => {
          const rgb = `rgb(${r}, ${g}, ${b})`;
          const hex = rgbToHex(rgb);
          expect(hex).toMatch(/^#[0-9a-f]{6}$/);
          expect(hexToRgb(hex)).toBe(rgb);
        },
      );

      forAll(
        60,
        (rng) => {
          const digits = "0123456789abcdefABCDEF";
          return {
            d1: digits[rng.int(0, digits.length - 1)],
            d2: digits[rng.int(0, digits.length - 1)],
            d3: digits[rng.int(0, digits.length - 1)],
          };
        },
        ({ d1, d2, d3 }) => {
          const short = `#${d1}${d2}${d3}`;
          const full = `#${d1}${d1}${d2}${d2}${d3}${d3}`.toLowerCase();
          expect(rgbToHex(short)).toBe(full);
          expect(rgbToHex(full.toUpperCase())).toBe(full);
        },
      );
    });
  });
});
