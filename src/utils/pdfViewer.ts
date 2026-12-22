const CSS_PX_PER_PDF_POINT = 96 / 72;

export function getPdfPageScale({
  pageWidth,
  availableWidth,
  fitWidth,
  zoom,
}: {
  pageWidth: number;
  availableWidth: number;
  fitWidth: boolean;
  zoom: number;
}): number {
  if (pageWidth <= 0) return 1;
  if (fitWidth) {
    if (availableWidth <= 0) return 1;
    return availableWidth / pageWidth;
  }
  return (zoom / 100) * CSS_PX_PER_PDF_POINT;
}
