import { describe, expect, it } from "vite-plus/test";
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
});
