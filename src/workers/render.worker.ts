import {
  CompileFormatEnum,
  createTypstCompiler,
  type TypstCompiler,
} from "@myriaddreamin/typst.ts/compiler";
import { MemoryAccessModel } from "@myriaddreamin/typst.ts/fs/memory";
import { FetchPackageRegistry } from "@myriaddreamin/typst.ts/fs/package";
import {
  preloadFontAssets,
  withAccessModel,
  withPackageRegistry,
} from "@myriaddreamin/typst.ts/options.init";
import type {
  RenderStage,
  RenderWorkerRequest,
  RenderWorkerResponse,
} from "../services/renderProtocol";

const PYODIDE_INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v0.29.3/full/";
const TYPST_COMPILER_WASM_URL =
  "https://cdn.jsdelivr.net/npm/@myriaddreamin/typst-ts-web-compiler@0.7.0/pkg/typst_ts_web_compiler_bg.wasm";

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

def _extract_typst_content(result, tmp_path: pathlib.Path) -> str:
    if isinstance(result, str):
        possible_path = pathlib.Path(result)
        if possible_path.exists() and possible_path.is_file():
            return possible_path.read_text(encoding="utf-8")
        return result
    if isinstance(result, pathlib.Path) and result.exists() and result.is_file():
        return result.read_text(encoding="utf-8")
    typ_files = sorted(tmp_path.rglob("*.typ"))
    if typ_files:
        return typ_files[0].read_text(encoding="utf-8")
    raise RuntimeError("RenderCV did not produce a Typst (.typ) output file.")

def render_yaml_to_typst(yaml_content: str) -> str:
    try:
        data = _load_yaml(yaml_content)
        if not isinstance(data, dict):
            raise ValueError("YAML content must be a mapping with a top-level 'cv' key.")

        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_path = pathlib.Path(tmp_dir)
            typ_out = tmp_path / "cv.typ"

            # RenderCV v2.x API
            try:
                from rendercv.schema.models.rendercv_model import RenderCVModel
                from rendercv.renderer.typst import generate_typst

                data.setdefault("settings", {})
                if isinstance(data["settings"], dict):
                    render_cmd = data["settings"].setdefault("render_command", {})
                    if isinstance(render_cmd, dict):
                        render_cmd["typst_path"] = str(typ_out)
                        render_cmd["dont_generate_pdf"] = True
                        render_cmd["dont_generate_png"] = True
                        render_cmd["dont_generate_html"] = True
                        render_cmd["dont_generate_markdown"] = True

                model = RenderCVModel.model_validate(data)
                result = generate_typst(model)
                return _extract_typst_content(result, tmp_path)
            except ImportError:
                pass

            # Fallback for earlier RenderCV v2.x / v1.x API
            from rendercv.data.models import RenderCVDataModel
            from rendercv.renderer.renderer import create_a_typst_file

            model = RenderCVDataModel.model_validate(data)
            result = create_a_typst_file(model, tmp_path)
            return _extract_typst_content(result, tmp_path)
    except Exception as exc:
        tb = traceback.format_exc()
        raise RuntimeError(f"RenderCV Typst generation failed: {exc}\\n{tb}") from exc
`;

let pyodideInstance: PyodideInterface | null = null;
let compilerInstance: TypstCompiler | null = null;
let latestRequestId = 0;
let renderQueue: Promise<void> = Promise.resolve();
let lastRenderedYaml: string | null = null;
let lastRenderedPdf: Uint8Array | null = null;
let lastRenderedTypst: string | null = null;

function emitStatus(
  requestId: number,
  stage: RenderStage,
  message: string,
  progress?: number,
): void {
  workerScope.postMessage({
    type: "STATUS_UPDATE",
    requestId,
    stage,
    message,
    progress,
  });
}

async function ensurePyodide(requestId: number): Promise<PyodideInterface> {
  if (pyodideInstance) return pyodideInstance;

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

async function ensureTypstCompiler(): Promise<TypstCompiler> {
  if (compilerInstance) return compilerInstance;

  const accessModel = new MemoryAccessModel();
  const compiler = createTypstCompiler();
  await compiler.init({
    beforeBuild: [
      preloadFontAssets({ assets: ["text"] }),
      withAccessModel(accessModel),
      withPackageRegistry(new FetchPackageRegistry(accessModel)),
    ],
    getModule: () => TYPST_COMPILER_WASM_URL,
  });

  compilerInstance = compiler;
  return compiler;
}

async function handleRender(request: RenderWorkerRequest): Promise<void> {
  const { requestId, yamlContent } = request;
  if (requestId !== latestRequestId) return;

  if (lastRenderedPdf && yamlContent === lastRenderedYaml) {
    const pdfBytes = lastRenderedPdf.slice();
    workerScope.postMessage(
      {
        type: "RENDER_SUCCESS",
        requestId,
        pdfBytes,
        typstSource: lastRenderedTypst ?? undefined,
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
    let typstSource: string;
    try {
      const output = await pyodide.runPythonAsync("render_yaml_to_typst(__rendercv_yaml_input__)");
      typstSource = typeof output === "string" ? output : "";
    } finally {
      pyodide.globals.delete("__rendercv_yaml_input__");
    }

    if (!typstSource.trim()) {
      throw new Error("RenderCV produced empty Typst output.");
    }
    if (requestId !== latestRequestId) return;

    emitStatus(requestId, "compiling-pdf", "Compiling PDF with Typst...", 85);

    compiler.addSource("/main.typ", typstSource);
    const { result, diagnostics } = await compiler.compile({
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
    lastRenderedYaml = yamlContent;
    lastRenderedPdf = new Uint8Array(result);
    lastRenderedTypst = typstSource;
    const pdfBytes = lastRenderedPdf.slice();
    workerScope.postMessage(
      {
        type: "RENDER_SUCCESS",
        requestId,
        pdfBytes,
        typstSource,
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

workerScope.onmessage = (event: MessageEvent<RenderWorkerRequest>) => {
  const message = event.data;
  if (message.type !== "RENDER") return;

  latestRequestId = message.requestId;
  renderQueue = renderQueue.then(() => handleRender(message));
};
