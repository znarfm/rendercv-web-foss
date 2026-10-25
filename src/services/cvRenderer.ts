import { STARTER_TEMPLATE_YAML } from "../config/options";

export interface RenderProgress {
  stage: "idle" | "loading-runtime" | "loading-packages" | "generating-typst" | "compiling-pdf" | "ready";
  message: string;
  progress?: number;
}

type ProgressListener = (progress: RenderProgress) => void;

let workerInstance: Worker | null = null;
let listeners: ProgressListener[] = [];
let pendingPromise: {
  resolve: (blob: Blob) => void;
  reject: (err: Error) => void;
} | null = null;

export function getInitialCvYaml(): string {
  return STARTER_TEMPLATE_YAML;
}

export function onRenderProgress(callback: ProgressListener): () => void {
  listeners.push(callback);
  return () => {
    listeners = listeners.filter((l) => l !== callback);
  };
}

function notify(progress: RenderProgress) {
  for (const listener of listeners) {
    try {
      listener(progress);
    } catch (e) {
      console.error("Progress listener error:", e);
    }
  }
}

function getOrCreateWorker(): Worker {
  if (workerInstance) return workerInstance;

  // In production Vite, use standard worker instantiation
  workerInstance = new Worker(
    new URL("../workers/render.worker.ts", import.meta.url),
    { type: "module" }
  );

  setupWorkerHandlers(workerInstance);
  return workerInstance;
}

function setupWorkerHandlers(worker: Worker) {
  worker.onmessage = (event: MessageEvent) => {
    const data = event.data;
    if (!data) return;

    if (data.type === "STATUS_UPDATE") {
      notify(data.progress);
    } else if (data.type === "RENDER_SUCCESS") {
      notify({ stage: "ready", message: "Render complete" });
      if (pendingPromise) {
        pendingPromise.resolve(data.pdfBlob);
        pendingPromise = null;
      }
    } else if (data.type === "RENDER_ERROR") {
      const err = new Error(data.error || "Unknown rendering error");
      if (pendingPromise) {
        pendingPromise.reject(err);
        pendingPromise = null;
      }
    }
  };

  worker.onerror = (err) => {
    const errorMsg = err.message || "Worker execution failed";
    if (pendingPromise) {
      pendingPromise.reject(new Error(errorMsg));
      pendingPromise = null;
    }
  };
}

export async function renderCvToPdf(yamlContent: string): Promise<Blob> {
  const worker = getOrCreateWorker();

  return new Promise<Blob>((resolve, reject) => {
    pendingPromise = { resolve, reject };
    worker.postMessage({
      type: "RENDER_CV",
      yamlContent,
    });
  });
}

export function resetRendererWorkerForTests(customWorker?: Worker) {
  if (workerInstance && typeof workerInstance.terminate === "function") {
    try {
      workerInstance.terminate();
    } catch {}
  }
  workerInstance = customWorker || null;
  if (workerInstance) {
    setupWorkerHandlers(workerInstance);
  }
  listeners = [];
  pendingPromise = null;
}
