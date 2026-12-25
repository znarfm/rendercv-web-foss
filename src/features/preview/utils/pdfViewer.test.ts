import { describe, it, expect } from "vite-plus/test";
import { getPdfPageScale } from "./pdfViewer";

describe("pdf viewer utilities", () => {
  it("fits page width to available width", () => {
    expect(
      getPdfPageScale({
        pageWidth: 595,
        availableWidth: 300,
        fitWidth: true,
        zoom: 100,
      }),
    ).toBeCloseTo(300 / 595);
  });

  it("falls back to scale 1 before layout has width", () => {
    expect(
      getPdfPageScale({
        pageWidth: 595,
        availableWidth: 0,
        fitWidth: true,
        zoom: 100,
      }),
    ).toBe(1);
  });

  it("maps zoom percentage to PDF points at 96dpi", () => {
    expect(
      getPdfPageScale({
        pageWidth: 595,
        availableWidth: 300,
        fitWidth: false,
        zoom: 150,
      }),
    ).toBeCloseTo(2);
  });
});
