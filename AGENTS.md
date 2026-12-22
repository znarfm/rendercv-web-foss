# Development Guide

RenderCV Web FOSS is a zero-backend, client-side resume builder powered by React, TypeScript, Vite+ (`vp`), Pyodide, and Typst WASM. Uses `pnpm` (pinned via `packageManager` in `package.json`).

## Scripts

- `vp dev`: Start local development server
- `vp build`: Build for production (`vpr build` also runs `tsrs` typecheck)
- `vp check`: Run Oxfmt, Oxlint (React + TypeScript + Vitest, type-aware), and `tsrs` typecheck
- `vp lint`: Run Oxlint
- `vp fmt`: Format with Oxfmt (`vp fmt --check` to verify)
- `vpr typecheck`: Run `tsrs` typecheck (`vp check --no-fmt --no-lint`)
- `vp test run`: Run unit tests with Vitest
- `vp preview`: Preview production build
