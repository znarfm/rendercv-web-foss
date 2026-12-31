import {
  CompileFormatEnum,
  createTypstCompiler,
  type TypstCompiler,
} from "@myriaddreamin/typst.ts/compiler";
import { MemoryAccessModel } from "@myriaddreamin/typst.ts/fs/memory";
import { FetchPackageRegistry } from "@myriaddreamin/typst.ts/fs/package";
import {
  loadFonts,
  withAccessModel,
  withPackageRegistry,
} from "@myriaddreamin/typst.ts/options.init";
import {
  FONT_AWESOME_FONT_URLS,
  FONT_FILES,
  RENDERCV_FONTS_CDN_PREFIX,
  extractFontFamiliesFromTypst,
} from "@/config/fonts";
import { getPhotoCacheKey } from "@/features/resumes/storage/photoStorage";
import type {
  RenderStage,
  RenderWorkerRequest,
  RenderWorkerResponse,
} from "@/features/preview/services/renderProtocol";

const PYODIDE_INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v0.29.3/full/";
const TYPST_COMPILER_WASM_URL =
  "https://cdn.jsdelivr.net/npm/@myriaddreamin/typst-ts-web-compiler@0.7.0/pkg/typst_ts_web_compiler_bg.wasm";
const ASSET_CACHE_NAME = "rendercv-wasm-assets-v1";
const RENDER_CACHE_MAX = 10;

const IMMUTABLE_CACHE_PREFIXES = [
  "https://cdn.jsdelivr.net/pyodide/v0.29.3/",
  "https://cdn.jsdelivr.net/npm/@myriaddreamin/typst-ts-web-compiler@0.7.0/",
  "https://cdn.jsdelivr.net/gh/typst/typst-assets@v0.13.1/",
  "https://cdn.jsdelivr.net/gh/typst/typst-dev-assets@v0.13.1/",
  RENDERCV_FONTS_CDN_PREFIX,
  "https://files.pythonhosted.org/packages/",
  "https://packages.typst.org/",
];

const SWR_CACHE_PREFIXES = ["https://pypi.org/pypi/"];

function isCacheableImmutableUrl(url: string): boolean {
  return IMMUTABLE_CACHE_PREFIXES.some((prefix) => url.startsWith(prefix));
}

function isCacheableSwrUrl(url: string): boolean {
  return SWR_CACHE_PREFIXES.some((prefix) => url.startsWith(prefix));
}

function installAssetCacheFetch(): void {
  if (typeof caches === "undefined" || typeof globalThis.fetch !== "function") return;
  const nativeFetch = globalThis.fetch.bind(globalThis);

  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    const url =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;

    const isImmutable = isCacheableImmutableUrl(url);
    const isSwr = !isImmutable && isCacheableSwrUrl(url);

    if (method.toUpperCase() !== "GET" || (!isImmutable && !isSwr)) {
      return nativeFetch(input, init);
    }

    try {
      const cache = await caches.open(ASSET_CACHE_NAME);
      const cached = await cache.match(url);
      if (cached) {
        if (isSwr) {
          void nativeFetch(input, init)
            .then((fresh) => {
              if (fresh.ok) {
                return cache.put(url, fresh);
              }
            })
            .catch(() => {
              // Ignore background refresh failures; cached metadata was already served.
            });
        }
        return cached;
      }

      const response = await nativeFetch(input, init);
      if (response.ok) {
        void cache.put(url, response.clone()).catch(() => {});
      }
      return response;
    } catch {
      return nativeFetch(input, init);
    }
  };
}

installAssetCacheFetch();

interface PyodideInterface {
  loadPackage(packages: string | string[]): Promise<void>;
  runPythonAsync(code: string): Promise<unknown>;
  globals: {
    set(key: string, value: unknown): void;
    delete(key: string): void;
  };
}

interface PyodideModule {
  loadPyodide(options: { indexURL: string }): Promise<PyodideInterface>;
}

const workerScope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<RenderWorkerRequest>) => void) | null;
  postMessage(message: RenderWorkerResponse, transfer?: Transferable[]): void;
};

const RENDER_HELPER_PYTHON = `
import json
import os
import pathlib
import tempfile
import traceback

def _load_yaml(yaml_content: str):
    try:
        from ruamel.yaml import YAML
        parser = YAML(typ="safe")
        return parser.load(yaml_content)
    except ImportError:
        import yaml
        return yaml.safe_load(yaml_content)

def _extract_file_content(result, tmp_path: pathlib.Path, pattern: str):
    if isinstance(result, str):
        possible_path = pathlib.Path(result)
        if possible_path.exists() and possible_path.is_file():
            return possible_path.read_text(encoding="utf-8")
        return result
    if isinstance(result, pathlib.Path) and result.exists() and result.is_file():
        return result.read_text(encoding="utf-8")
    files = sorted(tmp_path.rglob(pattern))
    if files:
        return files[0].read_text(encoding="utf-8")
    return None

def render_yaml_to_outputs(yaml_content: str, photo_filename=None, photo_bytes=None) -> str:
    try:
        data = _load_yaml(yaml_content)
        if not isinstance(data, dict):
            raise ValueError("YAML content must be a mapping with a top-level 'cv' key.")

        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_path = pathlib.Path(tmp_dir)
            if photo_filename and photo_bytes is not None:
                safe_name = pathlib.Path(str(photo_filename)).name
                target = tmp_path / safe_name
                raw = photo_bytes.to_bytes() if hasattr(photo_bytes, "to_bytes") else bytes(photo_bytes)
                target.write_bytes(raw)

            prev_cwd = os.getcwd()
            os.chdir(tmp_path)
            try:
                typ_out = tmp_path / "cv.typ"
                md_out = tmp_path / "cv.md"
                html_out = tmp_path / "cv.html"

                # RenderCV v2.x API
                try:
                    from rendercv.schema.models.rendercv_model import RenderCVModel
                    from rendercv.renderer.typst import generate_typst

                    data.setdefault("settings", {})
                    if isinstance(data["settings"], dict):
                        render_cmd = data["settings"].setdefault("render_command", {})
                        if isinstance(render_cmd, dict):
                            render_cmd["typst_path"] = str(typ_out)
                            render_cmd["markdown_path"] = str(md_out)
                            render_cmd["html_path"] = str(html_out)
                            render_cmd["dont_generate_pdf"] = True
                            render_cmd["dont_generate_png"] = True
                            render_cmd["dont_generate_html"] = False
                            render_cmd["dont_generate_markdown"] = False

                    model = RenderCVModel.model_validate(data)
                    typst_result = generate_typst(model)
                    typst_source = _extract_file_content(typst_result, tmp_path, "*.typ")
                    if typst_source is None:
                        raise RuntimeError("RenderCV did not produce a Typst (.typ) output file.")

                    markdown_source = None
                    html_source = None
                    try:
                        from rendercv.renderer.markdown import generate_markdown

                        md_result = generate_markdown(model)
                        markdown_source = _extract_file_content(md_result, tmp_path, "*.md")
                        md_path = pathlib.Path(md_result) if isinstance(md_result, (str, pathlib.Path)) else md_out
                        if md_path.exists() and md_path.is_file():
                            try:
                                from rendercv.renderer.html import generate_html

                                html_result = generate_html(model, md_path)
                                html_source = _extract_file_content(html_result, tmp_path, "*.html")
                            except Exception:
                                html_source = None
                    except Exception:
                        markdown_source = None
                        html_source = None

                    return json.dumps({
                        "typst": typst_source,
                        "markdown": markdown_source,
                        "html": html_source,
                    })
                except ImportError:
                    pass

                # Fallback for earlier RenderCV v2.x / v1.x API
                from rendercv.data.models import RenderCVDataModel
                from rendercv.renderer.renderer import create_a_typst_file

                model = RenderCVDataModel.model_validate(data)
                result = create_a_typst_file(model, tmp_path)
                typst_source = _extract_file_content(result, tmp_path, "*.typ")
                if typst_source is None:
                    raise RuntimeError("RenderCV did not produce a Typst (.typ) output file.")
                return json.dumps({
                    "typst": typst_source,
                    "markdown": None,
                    "html": None,
                })
            finally:
                os.chdir(prev_cwd)
    except Exception as exc:
        tb = traceback.format_exc()
        raise RuntimeError(f"RenderCV Typst generation failed: {exc}\\n{tb}") from exc
`;

interface CachedRender {
  pdfBytes: Uint8Array;
  typstSource: string;
  markdownSource?: string;
  htmlSource?: string;
}

type RenderCommand = Extract<RenderWorkerRequest, { type: "RENDER" }>;

let pyodideInstance: PyodideInterface | null = null;
let pyodidePromise: Promise<PyodideInterface> | null = null;
let compilerInstance: TypstCompiler | null = null;
let compilerPromise: Promise<TypstCompiler> | null = null;
const sharedAccessModel = new MemoryAccessModel();
const loadedFontFamilies = new Set<string>();
let mountedPhotoPath: string | null = null;
let latestRequestId = 0;
let isRendering = false;
let pendingRequest: RenderCommand | null = null;
const renderCache = new Map<string, CachedRender>();

function getCachedRender(yaml: string): CachedRender | undefined {
  const hit = renderCache.get(yaml);
  if (!hit) return undefined;
  // Promote to most-recently-used
  renderCache.delete(yaml);
  renderCache.set(yaml, hit);
  return hit;
}

function setCachedRender(yaml: string, entry: CachedRender): void {
  renderCache.delete(yaml);
  renderCache.set(yaml, entry);
  if (renderCache.size > RENDER_CACHE_MAX) {
    const oldestKey = renderCache.keys().next().value;
    if (oldestKey !== undefined) {
      renderCache.delete(oldestKey);
    }
  }
}

function emitStatus(
  requestId: number,
  stage: RenderStage,
  message: string,
  progress?: number,
): void {
  if (requestId === 0) return;
  workerScope.postMessage({
    type: "STATUS_UPDATE",
    requestId,
    stage,
    message,
    progress,
  });
}

async function loadPyodideRuntime(requestId: number): Promise<PyodideInterface> {
  emitStatus(requestId, "loading-runtime", "Loading Python runtime (Pyodide)...", 15);
  const pyodideModule = (await import(
    /* @vite-ignore */ `${PYODIDE_INDEX_URL}pyodide.mjs`
  )) as PyodideModule;

  const pyodide = await pyodideModule.loadPyodide({
    indexURL: PYODIDE_INDEX_URL,
  });

  emitStatus(requestId, "loading-packages", "Installing RenderCV packages...", 40);
  // Preload Pyodide v0.29.3 prebuilt WASM wheels (pydantic 2.12.5 + pydantic-core 2.41.5 + jinja2 3.1.6).
  await pyodide.loadPackage(["micropip", "pydantic", "jinja2", "pyyaml"]);
  await pyodide.runPythonAsync(`
import micropip
await micropip.install(
    [
        "markdown>=3.10.2",
        "phonenumbers>=9.0.24",
        "pydantic-extra-types>=2.11.0",
        "email-validator",
        "ruamel.yaml>=0.19.1",
    ],
    keep_going=True,
)
# Install rendercv with deps=False so micropip keeps Pyodide's prebuilt WASM pydantic-core.
await micropip.install("rendercv==2.8", deps=False)
`);
  await pyodide.runPythonAsync(RENDER_HELPER_PYTHON);

  pyodideInstance = pyodide;
  return pyodide;
}

function ensurePyodide(requestId: number): Promise<PyodideInterface> {
  if (pyodideInstance) return Promise.resolve(pyodideInstance);
  if (pyodidePromise) return pyodidePromise;

  pyodidePromise = loadPyodideRuntime(requestId).catch((err: unknown) => {
    pyodidePromise = null;
    throw err;
  });
  return pyodidePromise;
}

function getLoadedFontUrls(): string[] {
  const urls = [...FONT_AWESOME_FONT_URLS];
  for (const family of loadedFontFamilies) {
    const files = FONT_FILES[family];
    if (files) {
      urls.push(...files);
    }
  }
  return urls;
}

async function loadTypstCompiler(): Promise<TypstCompiler> {
  const compiler = createTypstCompiler();
  await compiler.init({
    beforeBuild: [
      loadFonts(getLoadedFontUrls(), { assets: ["text"] }),
      withAccessModel(sharedAccessModel),
      withPackageRegistry(new FetchPackageRegistry(sharedAccessModel)),
    ],
    // Pass single object required by wasm-bindgen init (typst.ts 0.7.0 types still declare bare URL).
    getModule: () => ({ module_or_path: TYPST_COMPILER_WASM_URL }) as unknown as string,
  });

  compilerInstance = compiler;
  return compiler;
}

function ensureTypstCompiler(): Promise<TypstCompiler> {
  if (compilerInstance) return Promise.resolve(compilerInstance);
  if (compilerPromise) return compilerPromise;

  compilerPromise = loadTypstCompiler().catch((err: unknown) => {
    compilerPromise = null;
    throw err;
  });
  return compilerPromise;
}

function disposeCompiler(compiler: TypstCompiler): void {
  const disposable = compiler as TypstCompiler & {
    dispose?: () => void;
    free?: () => void;
  };
  try {
    if (typeof disposable.dispose === "function") {
      disposable.dispose();
    } else if (typeof disposable.free === "function") {
      disposable.free();
    }
  } catch {
    // Ignore cleanup errors on superseded compiler instances.
  }
}

async function ensureTypstFonts(
  typstSource: string,
  requestId: number,
  currentCompiler: TypstCompiler,
): Promise<TypstCompiler> {
  const requiredFamilies = extractFontFamiliesFromTypst(typstSource);
  const missingFamilies = requiredFamilies.filter((family) => !loadedFontFamilies.has(family));
  if (missingFamilies.length === 0) {
    return currentCompiler;
  }

  emitStatus(requestId, "compiling-pdf", `Loading fonts (${missingFamilies.join(", ")})...`, 78);
  for (const family of missingFamilies) {
    loadedFontFamilies.add(family);
  }

  compilerPromise = loadTypstCompiler()
    .then((nextCompiler) => {
      if (nextCompiler !== currentCompiler) {
        if (mountedPhotoPath) {
          sharedAccessModel.removeFile(mountedPhotoPath);
          mountedPhotoPath = null;
        }
        disposeCompiler(currentCompiler);
      }
      return nextCompiler;
    })
    .catch((err: unknown) => {
      for (const family of missingFamilies) {
        loadedFontFamilies.delete(family);
      }
      compilerPromise = null;
      compilerInstance = currentCompiler;
      throw err;
    });
  return compilerPromise;
}

async function handleRender(request: RenderCommand): Promise<void> {
  const { requestId, yamlContent, photo } = request;
  if (requestId !== latestRequestId) return;

  const cacheKey = `${yamlContent}\n__photo__:${getPhotoCacheKey(photo)}`;
  const cached = getCachedRender(cacheKey);
  if (cached) {
    const pdfBytes = cached.pdfBytes.slice();
    workerScope.postMessage(
      {
        type: "RENDER_SUCCESS",
        requestId,
        pdfBytes,
        typstSource: cached.typstSource,
        markdownSource: cached.markdownSource,
        htmlSource: cached.htmlSource,
      },
      [pdfBytes.buffer],
    );
    return;
  }

  try {
    const [pyodide, compiler] = await Promise.all([
      ensurePyodide(requestId),
      ensureTypstCompiler(),
    ]);
    if (requestId !== latestRequestId) return;

    emitStatus(requestId, "generating-typst", "Generating Typst source...", 65);
    pyodide.globals.set("__rendercv_yaml_input__", yamlContent);
    pyodide.globals.set("__rendercv_photo_filename__", photo?.filename ?? null);
    pyodide.globals.set("__rendercv_photo_bytes__", photo?.bytes ?? null);
    let typstSource = "";
    let markdownSource: string | undefined;
    let htmlSource: string | undefined;
    try {
      const output = await pyodide.runPythonAsync(
        "render_yaml_to_outputs(__rendercv_yaml_input__, __rendercv_photo_filename__, __rendercv_photo_bytes__)",
      );
      if (typeof output === "string") {
        const parsed = JSON.parse(output) as {
          typst?: unknown;
          markdown?: unknown;
          html?: unknown;
        };
        typstSource = typeof parsed.typst === "string" ? parsed.typst : "";
        markdownSource = typeof parsed.markdown === "string" ? parsed.markdown : undefined;
        htmlSource = typeof parsed.html === "string" ? parsed.html : undefined;
      }
    } finally {
      pyodide.globals.delete("__rendercv_yaml_input__");
      pyodide.globals.delete("__rendercv_photo_filename__");
      pyodide.globals.delete("__rendercv_photo_bytes__");
    }

    if (!typstSource.trim()) {
      throw new Error("RenderCV produced empty Typst output.");
    }
    if (requestId !== latestRequestId) return;

    const activeCompiler = await ensureTypstFonts(typstSource, requestId, compiler);
    if (requestId !== latestRequestId) return;

    emitStatus(requestId, "compiling-pdf", "Compiling PDF with Typst...", 85);

    const nextPhotoPath = photo ? `/${photo.filename}` : null;
    if (mountedPhotoPath && mountedPhotoPath !== nextPhotoPath) {
      activeCompiler.unmapShadow(mountedPhotoPath);
      sharedAccessModel.removeFile(mountedPhotoPath);
      mountedPhotoPath = null;
    }
    if (photo && nextPhotoPath) {
      sharedAccessModel.insertFile(nextPhotoPath, photo.bytes, new Date());
      activeCompiler.mapShadow(nextPhotoPath, photo.bytes);
      mountedPhotoPath = nextPhotoPath;
    }

    activeCompiler.addSource("/main.typ", typstSource);
    const { result, diagnostics } = await activeCompiler.compile({
      mainFilePath: "/main.typ",
      format: CompileFormatEnum.pdf,
      diagnostics: "full",
    });

    const formattedDiagnostics = (diagnostics ?? []).map((d) => {
      const location = [d.path, d.range].filter(Boolean).join(":");
      return location ? `${location}: ${d.severity}: ${d.message}` : `${d.severity}: ${d.message}`;
    });

    const hasError = (diagnostics ?? []).some((d) => d.severity.toLowerCase() === "error");

    if (!result || hasError) {
      const details =
        formattedDiagnostics.length > 0
          ? formattedDiagnostics.join("\n")
          : "Typst compiler returned no PDF output.";
      throw new Error(`Typst compilation failed:\n${details}`);
    }

    if (requestId !== latestRequestId) return;

    // Copy out of WASM linear memory so transferring the buffer never detaches it.
    const storedBytes = new Uint8Array(result);
    setCachedRender(cacheKey, {
      pdfBytes: storedBytes,
      typstSource,
      markdownSource,
      htmlSource,
    });
    const pdfBytes = storedBytes.slice();
    workerScope.postMessage(
      {
        type: "RENDER_SUCCESS",
        requestId,
        pdfBytes,
        typstSource,
        markdownSource,
        htmlSource,
      },
      [pdfBytes.buffer],
    );
  } catch (err) {
    if (requestId !== latestRequestId) return;
    const error = err instanceof Error ? err.message : String(err);
    workerScope.postMessage({
      type: "RENDER_ERROR",
      requestId,
      error,
    });
  }
}

async function drainRenderQueue(): Promise<void> {
  if (isRendering) return;
  isRendering = true;
  try {
    while (pendingRequest) {
      const next = pendingRequest;
      pendingRequest = null;
      await handleRender(next);
    }
  } finally {
    isRendering = false;
  }
}

workerScope.onmessage = (event: MessageEvent<RenderWorkerRequest>) => {
  const message = event.data;
  if (message.type === "PREWARM") {
    void Promise.all([ensurePyodide(0), ensureTypstCompiler()]).catch(() => {
      // Silent prewarm failure; the next real RENDER retries and reports errors.
    });
    return;
  }
  if (message.type !== "RENDER") return;

  latestRequestId = message.requestId;
  pendingRequest = message;
  void drainRenderQueue();
};
