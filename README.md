# RenderCV Web FOSS

Client-side [RenderCV](https://rendercv.com) editor and PDF previewer with zero backend required. Runs RenderCV via Pyodide and compiles Typst to PDF/SVG in the browser via Typst WASM, suitable for static hosting.

## Features

- Visual form editor (CV, Design, Locale, Settings) synced with YAML
- Monaco YAML editor for raw or tab-scoped editing
- Live in-browser rendering using Pyodide + Typst WASM
- Multiple resume management in browser storage
- Light, dark, and system theme modes with preview zoom controls

## Development

Requires `pnpm`.

```bash
pnpm install
pnpm dev        # Start local dev server
pnpm build      # Typecheck and build for production
pnpm test       # Run Vitest unit tests
pnpm lint       # Lint code
pnpm typecheck  # Typecheck codebase
pnpm preview    # Preview production build
```
