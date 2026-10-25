# Specification: Client-Side Serverless RenderCV via Wasm

## Problem Statement

Users currently depend on a stateful, hosted Python FastAPI backend running the `rendercv` CLI binary to compile their YAML resumes into PDF files. This architecture creates monthly cloud hosting costs, deployment friction, rate limits, cold-start latencies, and security/privacy concerns regarding sending private CV and personal identifiable information (PII) over the network to a third-party server.

## Solution

Convert the application into a 100% serverless, zero-cost, client-side static web application deployable to static hosts such as Cloudflare Pages. Replace the backend `/api/render` and `/api/initial-cv` HTTP endpoints with an in-browser Web Worker running a two-stage WebAssembly compilation pipeline:
1. Pyodide executes the RenderCV data processing and templating logic to produce Typst markup (`.typ`).
2. `@myriaddreamin/typst.ts` (Typst WebAssembly compiler) compiles the Typst markup directly to a PDF Uint8Array/Blob in browser memory.
Real-time progress updates are reported to the UI during initialization and compilation, maintaining complete data privacy and offline capability.

## User Stories

1. As a job seeker, I want to compile and preview my RenderCV resume without sending my personal data to a remote server, so that my personal identifiable information remains completely private on my machine.
2. As a site operator, I want to host the RenderCV web app for free on Cloudflare Pages without running a backend container, so that maintenance costs and server infrastructure bills remain at $0/month.
3. As a user on first load, I want to see clear, real-time progress indicators (e.g., downloading Python runtime, loading packages, initializing Typst compiler), so that I understand background initialization progress without assuming the app is hung.
4. As a returning user, I want the Wasm binaries and Python wheels cached in my browser, so that subsequent CV renderings start almost instantly without re-downloading large packages.
5. As an editor, I want my CV to automatically re-compile in the background with debouncing as I edit YAML or visual form fields, so that I get a responsive live PDF preview.
6. As an editor making syntax errors in YAML or Typst parameters, I want clear, human-readable error messages displayed in the UI, so that I can promptly correct my input.
7. As a mobile or desktop user, I want full rendering capabilities without an active internet connection after initial cache, so that I can tweak and export my resume offline.
8. As a user starting for the first time, I want a default starter CV loaded automatically without hitting `/api/initial-cv`, so that I have a working document immediately available.
9. As a user downloading my CV, I want to click "Download PDF" and receive the compiled vector PDF generated directly from memory, so that I get standard, ATS-friendly vector output.
10. As a power user, I want the compilation process isolated in a Web Worker, so that typing in the Monaco code editor or navigating the visual form editor never stutters or drops frames.

## Implementation Decisions

### 1. Architectural Boundaries & Modules
- **`src/workers/render.worker.ts`**: Dedicated Web Worker running Pyodide and `@myriaddreamin/typst.ts`. Receives messages of type `RENDER_CV` with raw YAML content and emits status events (`STATUS_UPDATE`, `RENDER_SUCCESS`, `RENDER_ERROR`).
- **`src/services/cvRenderer.ts`**: High-level TypeScript client service singleton. Wraps the worker communication in a promise-based or event-subscription API. Exposes:
  ```typescript
  export interface RenderProgress {
    stage: 'idle' | 'loading-runtime' | 'loading-packages' | 'generating-typst' | 'compiling-pdf' | 'ready';
    message: string;
    progress?: number;
  }

  export function renderCvToPdf(yamlContent: string): Promise<Blob>;
  export function onRenderProgress(cb: (progress: RenderProgress) => void): () => void;
  export function getInitialCvYaml(): string;
  ```
- **`src/App.tsx`**: Replace `fetch("/api/render")` and `fetch("/api/initial-cv")` calls with `renderCvToPdf()` and `getInitialCvYaml()` from `src/services/cvRenderer.ts`. Hook render progress state into the UI toolbar and status overlay.
- **`public/` & Vite Config**: Ensure WebAssembly `.wasm` files and Pyodide assets are properly served with cross-origin headers (`COOP`/`COEP` if shared memory is required, though standard Typst/Pyodide single-threaded execution avoids strict cross-origin isolation requirements).

### 2. Typst & Pyodide Integration Pipeline
- **Stage 1 (YAML to Typst)**: Pyodide loads micropip and `rendercv` (or a lightweight RenderCV pure-Python template generator). It ingests the YAML input and produces the raw Typst file content.
- **Stage 2 (Typst to PDF)**: `@myriaddreamin/typst.ts` compiles the `.typ` string directly to PDF bytes in WebAssembly, resolving standard fonts embedded in the bundle.
- **Starter Template**: Extract default template directly into static frontend bundle (`src/config/starterCv.ts`), removing any reliance on `/api/initial-cv`.

## Testing Decisions

- **Testing Philosophy**: Test external behavior at the highest boundary seam (`cvRenderer` service and worker message interface). Do not test Pyodide or Typst internals directly.
- **Primary Seam**: `src/services/cvRenderer.ts` using Vitest with mocked Web Worker message exchanges to test error transitions, debouncing, and payload handling.
- **Prior Art**: Follow existing Vitest test patterns seen in [yamlAdapter.test.ts](file:///home/nard/Projects/rendercv-oss/src/utils/yamlAdapter.test.ts) and [cvStorage.test.ts](file:///home/nard/Projects/rendercv-oss/src/utils/cvStorage.test.ts).

## Out of Scope

- Hosting a fallback backend or server-side rendering API.
- Support for LaTeX-based legacy RenderCV themes (only modern Typst engine is supported).
- Multi-user authentication or cloud database synchronization (all resume state remains in client localStorage).

## Further Notes

- Target deployment: Cloudflare Pages via `vp build` (outputs to `dist/`). Zero server cost, infinite bandwidth on free tier.
- Pyodide initial bundle load is ~15-20MB. Assets must be cached via Cache API / Service Worker after initial load.
