# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Developers and engineers who want RenderCV's YAML/Typst resume quality without installing Python or LaTeX, and who value privacy-first local storage.

## Product Purpose

Free, open-source, zero-backend browser editor and live PDF previewer for [RenderCV](https://rendercv.com). Users author and refine resumes using either a visual form editor or a schema-validated YAML editor, preview compiled Typst PDF output live, and export submission-ready files without leaving the browser or creating an account.

## Positioning

- **100% client-side privacy:** Zero backend, no accounts, no telemetry; resume YAML and photos stay in browser storage (`localStorage` / IndexedDB).
- **Upstream RenderCV parity:** Runs actual RenderCV via Pyodide in a Web Worker and compiles Typst via Typst WASM, preserving upstream YAML schema, themes, and Typst output.
- **Bidirectional editing:** Visual form editor (CV, Design, Locale, Settings) stays synced with a Monaco YAML editor and live PDF preview.
- **Zero-install workflow:** Static-hosted web app eliminating Python, CLI, and LaTeX setup.

## Operating Context

- Desktop-first split-pane editing (resume sidebar, visual/YAML editor, live PDF preview); mobile uses tab-based editor/preview switching.
- Multiple resumes managed locally with import/export (YAML, ZIP backup/restore) and direct exports (PDF, YAML, Typst `.typ`, HTML, Markdown, PNG).
- Keyboard-driven workflow with command palette (`Mod+K`), undo/redo (`Mod+Z` / `Mod+Shift+Z`), sidebar toggle (`Mod+\`), zoom/fit-width (`Mod+-` / `Mod+=` / `Mod+0`), and quick PDF download (`Mod+S`).
- Full offline / PWA support expected after the initial runtime load (Pyodide, Typst WASM, and assets cached via service worker).

## Capabilities and Constraints

- **Strictly zero-backend & FOSS:** No accounts, no server-side storage, no telemetry, no paywalls. Must remain suitable for static hosting.
- **Core features:** Visual form editor (CV, Design, Locale, Settings), Monaco YAML editor with schema validation, Pyodide + Typst WASM Web Worker rendering, multi-resume local storage with photo storage, ZIP backup/restore, preview zoom/fit-width, light/dark/system themes.
- **Built-in RenderCV themes:** `classic`, `harvard`, `engineeringresumes`, `engineeringclassic`, `sb2nov`, `moderncv`.
- **Upstream compatibility:** Keep YAML schema and generated Typst/PDF/HTML/Markdown output faithful to upstream `rendercv/rendercv`.
- **Layout priority:** Desktop-first split-pane editing; mobile must remain usable via tab switching.
- **Offline requirement:** Full offline / PWA functionality after initial runtime load.

## Brand Commitments

- **Name:** RenderCV Web (`RenderCV Web FOSS`)
- **Repository:** `https://github.com/znarfm/rendercv-web-foss`
- **Live URL:** `https://rendercv.meinard.dev/`
- **Author:** Meinard (`https://meinard.dev`)
- **Upstream project:** Based on `https://github.com/rendercv/rendercv` (`https://rendercv.com`, `https://docs.rendercv.com`).
- **Voice:** Direct, technical, no marketing hype.

## Evidence on Hand

- `README.md` — Project overview, feature list, and dev commands.
- `index.html` — SEO metadata, structured data (`WebApplication` JSON-LD), and noscript summary.
- `public/llms.txt` — Concise product summary, links, and built-in theme descriptions.
- `public/manifest.webmanifest` & `public/sw.js` — PWA manifest and service worker.
- `public/favicon.svg` & `public/og-image.jpg` — Existing brand icon and Open Graph preview image.
- Note: No user testimonials, pricing tiers, or usage benchmarks exist (and must not be fabricated).

## Product Principles

1. **Local-first by default:** Never require network calls for user resume data, accounts, or exports; keep everything inspectable and portable via YAML and ZIP.
2. **Faithful to RenderCV:** Prefer upstream schema, theme defaults, and Typst output over custom incompatible forks.
3. **Dual-mode parity:** Visual form editing and raw YAML editing are first-class peers that stay cleanly synchronized.
4. **Fast, focused workspace:** Prioritize editing clarity, keyboard efficiency, and immediate preview feedback over chrome or marketing clutter.
5. **Accessible and resilient offline:** Maintain WCAG AA accessibility, full keyboard navigation, and reliable offline operation after initial runtime download.

## Accessibility & Inclusion

- Target **WCAG AA** contrast and accessibility compliance.
- **Keyboard-first navigation:** All primary actions, navigation, command palette, zoom, undo/redo, and exports must be reachable and operable via keyboard with visible focus indicators and shortcut hints.
