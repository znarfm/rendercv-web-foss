export const RENDERCV_FONTS_CDN_PREFIX =
  "https://cdn.jsdelivr.net/gh/rendercv/rendercv-fonts@v0.5.1/";
const RENDERCV_FONTS_BASE = `${RENDERCV_FONTS_CDN_PREFIX}rendercv_fonts`;
const TYPST_TEXT_FONTS_BASE = "https://cdn.jsdelivr.net/gh/typst/typst-assets@v0.13.1/files/fonts";

function rendercvFontUrl(relativePath: string): string {
  return `${RENDERCV_FONTS_BASE}/${relativePath.split("/").map(encodeURIComponent).join("/")}`;
}

export const FONT_AWESOME_FONT_URLS: readonly string[] = [
  rendercvFontUrl("Font Awesome 7/Font Awesome 7 Brands-Regular-400.otf"),
  rendercvFontUrl("Font Awesome 7/Font Awesome 7 Free-Regular-400.otf"),
  rendercvFontUrl("Font Awesome 7/Font Awesome 7 Free-Solid-900.otf"),
];

/**
 * Extra font files loaded on demand from CDN for Typst PDF compilation.
 * Families with an empty array are already bundled by typst.ts `assets: ["text"]`.
 */
export const FONT_FILES: Record<string, readonly string[]> = {
  "Source Sans 3": [
    rendercvFontUrl("Source Sans 3/SourceSans3-Regular.ttf"),
    rendercvFontUrl("Source Sans 3/SourceSans3-Bold.ttf"),
    rendercvFontUrl("Source Sans 3/SourceSans3-Italic.ttf"),
    rendercvFontUrl("Source Sans 3/SourceSans3-BoldItalic.ttf"),
  ],
  XCharter: [
    rendercvFontUrl("XCharter/XCharter-Regular.otf"),
    rendercvFontUrl("XCharter/XCharter-Bold.otf"),
    rendercvFontUrl("XCharter/XCharter-Italic.otf"),
    rendercvFontUrl("XCharter/XCharter-BoldItalic.otf"),
  ],
  Raleway: [
    rendercvFontUrl("Raleway/Raleway-Regular.ttf"),
    rendercvFontUrl("Raleway/Raleway-Bold.ttf"),
    rendercvFontUrl("Raleway/Raleway-Italic.ttf"),
    rendercvFontUrl("Raleway/Raleway-BoldItalic.ttf"),
  ],
  "New Computer Modern": [],
  Fontin: [
    rendercvFontUrl("Fontin/Fontin-Regular.otf"),
    rendercvFontUrl("Fontin/Fontin-Bold.otf"),
    rendercvFontUrl("Fontin/Fontin-Italic.otf"),
  ],
  Roboto: [
    rendercvFontUrl("Roboto/Roboto-Regular.ttf"),
    rendercvFontUrl("Roboto/Roboto-Bold.ttf"),
    rendercvFontUrl("Roboto/Roboto-Italic.ttf"),
    rendercvFontUrl("Roboto/Roboto-BoldItalic.ttf"),
  ],
  "Open Sans": [
    rendercvFontUrl("Open Sans/OpenSans-Regular.ttf"),
    rendercvFontUrl("Open Sans/OpenSans-Bold.ttf"),
    rendercvFontUrl("Open Sans/OpenSans-Italic.ttf"),
    rendercvFontUrl("Open Sans/OpenSans-BoldItalic.ttf"),
  ],
  Lato: [
    rendercvFontUrl("Lato/Lato-Regular.ttf"),
    rendercvFontUrl("Lato/Lato-Bold.ttf"),
    rendercvFontUrl("Lato/Lato-Italic.ttf"),
    rendercvFontUrl("Lato/Lato-BoldItalic.ttf"),
  ],
  "EB Garamond": [
    rendercvFontUrl("EB Garamond/EBGaramond-Regular.ttf"),
    rendercvFontUrl("EB Garamond/EBGaramond-Bold.ttf"),
    rendercvFontUrl("EB Garamond/EBGaramond-Italic.ttf"),
    rendercvFontUrl("EB Garamond/EBGaramond-BoldItalic.ttf"),
  ],
  "Linux Libertine": [],
};

/**
 * Single Regular weight URL per family for live preview in the font selector UI.
 */
export const FONT_PREVIEW_URLS: Record<string, string> = {
  "Source Sans 3": rendercvFontUrl("Source Sans 3/SourceSans3-Regular.ttf"),
  XCharter: rendercvFontUrl("XCharter/XCharter-Regular.otf"),
  Raleway: rendercvFontUrl("Raleway/Raleway-Regular.ttf"),
  "New Computer Modern": `${TYPST_TEXT_FONTS_BASE}/NewCM10-Regular.otf`,
  Fontin: rendercvFontUrl("Fontin/Fontin-Regular.otf"),
  Roboto: rendercvFontUrl("Roboto/Roboto-Regular.ttf"),
  "Open Sans": rendercvFontUrl("Open Sans/OpenSans-Regular.ttf"),
  Lato: rendercvFontUrl("Lato/Lato-Regular.ttf"),
  "EB Garamond": rendercvFontUrl("EB Garamond/EBGaramond-Regular.ttf"),
  "Linux Libertine": `${TYPST_TEXT_FONTS_BASE}/LibertinusSerif-Regular.otf`,
};

const QUOTED_NAME_RE = /"([^"]+)"/g;
const FONT_DECL_RE = /\bfont\s*:\s*(?:\(([^)]*)\)|"([^"]+)")/g;

/**
 * Extracts known CDN font family names referenced in generated Typst source.
 */
export function extractFontFamiliesFromTypst(typstSource: string): string[] {
  const found = new Set<string>();
  const normalizedLookup = new Map<string, string>();
  for (const family of Object.keys(FONT_FILES)) {
    normalizedLookup.set(family.toLowerCase(), family);
  }

  for (const match of typstSource.matchAll(FONT_DECL_RE)) {
    if (match[2]) {
      const canonical = normalizedLookup.get(match[2].toLowerCase());
      if (canonical && FONT_FILES[canonical].length > 0) {
        found.add(canonical);
      }
      continue;
    }
    if (match[1]) {
      for (const item of match[1].matchAll(QUOTED_NAME_RE)) {
        const canonical = normalizedLookup.get(item[1].toLowerCase());
        if (canonical && FONT_FILES[canonical].length > 0) {
          found.add(canonical);
        }
      }
    }
  }

  return [...found];
}

const PREVIEW_FONT_PREFIX = "RenderCV Preview ";

const previewLoadStarted = new Set<string>();

function getPreviewFontFaceFamily(fontName: string): string {
  return `${PREVIEW_FONT_PREFIX}${fontName}`;
}

/**
 * Registers CSS FontFace entries for all font selector previews once per session.
 * Uses a prefixed family name so preview faces never override UI font stacks (e.g. Roboto).
 */
export function loadPreviewFonts(): void {
  if (typeof document === "undefined" || typeof FontFace === "undefined") return;

  for (const [family, url] of Object.entries(FONT_PREVIEW_URLS)) {
    if (previewLoadStarted.has(family)) continue;
    previewLoadStarted.add(family);

    const face = new FontFace(getPreviewFontFaceFamily(family), `url("${url}")`);
    document.fonts.add(face);
    void face.load().catch(() => {
      // Allow retry if offline or transient network error.
      previewLoadStarted.delete(family);
      document.fonts.delete(face);
    });
  }
}

export function getPreviewFontFamily(fontName: string): string {
  return `"${getPreviewFontFaceFamily(fontName)}", var(--font-sans)`;
}
