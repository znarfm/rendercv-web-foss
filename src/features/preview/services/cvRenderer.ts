import { STARTER_TEMPLATE_YAML } from "@/config/options";
import type {
  RenderPhotoAsset,
  RenderProgress,
  RenderStage,
  RenderWorkerRequest,
  RenderWorkerResponse,
} from "./renderProtocol";

export type { RenderPhotoAsset, RenderProgress, RenderStage };

interface RenderResult {
  blob: Blob;
  typstSource: string | null;
  markdownSource: string | null;
  htmlSource: string | null;
  warnings: string[];
}

interface PendingRender {
  requestId: number;
  resolve: (result: RenderResult) => void;
  reject: (err: Error) => void;
}

type ProgressListener = (progress: RenderProgress) => void;

const progressListeners = new Set<ProgressListener>();
let worker: Worker | null = null;
let nextRequestId = 0;
let pendingRender: PendingRender | null = null;

function emitProgress(progress: RenderProgress): void {
  for (const listener of progressListeners) {
    listener(progress);
  }
}

function createSupersededError(): Error {
  const err = new Error("Render request superseded by a newer request.");
  err.name = "RenderSupersededError";
  return err;
}

function handleWorkerMessage(event: MessageEvent<RenderWorkerResponse>): void {
  const data = event.data;
  if (!pendingRender || data.requestId !== pendingRender.requestId) {
    return;
  }

  if (data.type === "STATUS_UPDATE") {
    emitProgress({
      stage: data.stage,
      message: data.message,
      progress: data.progress,
    });
    return;
  }

  const current = pendingRender;
  pendingRender = null;

  if (data.type === "RENDER_SUCCESS") {
    emitProgress({ stage: "ready", message: "PDF ready", progress: 100 });
    const bytes = new Uint8Array(data.pdfBytes);
    current.resolve({
      blob: new Blob([bytes], { type: "application/pdf" }),
      typstSource: data.typstSource ?? null,
      markdownSource: data.markdownSource ?? null,
      htmlSource: data.htmlSource ?? null,
      warnings: data.warnings ?? [],
    });
    return;
  }

  if (data.type === "RENDER_ERROR") {
    current.reject(new Error(data.error));
  }
}

function handleWorkerError(event: ErrorEvent): void {
  const deadWorker = worker;
  worker = null;
  if (deadWorker) {
    deadWorker.onmessage = null;
    deadWorker.onerror = null;
    deadWorker.terminate?.();
  }
  if (!pendingRender) return;
  const current = pendingRender;
  pendingRender = null;
  current.reject(new Error(event.message || "Render worker encountered an error."));
}

function attachWorkerListeners(instance: Worker): void {
  instance.onmessage = handleWorkerMessage;
  instance.onerror = handleWorkerError;
}

function getOrCreateWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL("../workers/render.worker.ts", import.meta.url), {
      type: "module",
    });
    attachWorkerListeners(worker);
  }
  return worker;
}

export function getInitialCvYaml(): string {
  return STARTER_TEMPLATE_YAML;
}

export function onRenderProgress(cb: ProgressListener): () => void {
  progressListeners.add(cb);
  return () => {
    progressListeners.delete(cb);
  };
}

export function prewarmRenderer(): void {
  const instance = getOrCreateWorker();
  const message: RenderWorkerRequest = { type: "PREWARM" };
  instance.postMessage(message);
}

export function renderCvToPdf(
  yamlContent: string,
  photo?: RenderPhotoAsset | null,
): Promise<RenderResult> {
  const instance = getOrCreateWorker();

  if (pendingRender) {
    const previous = pendingRender;
    pendingRender = null;
    previous.reject(createSupersededError());
  }

  const requestId = ++nextRequestId;

  return new Promise<RenderResult>((resolve, reject) => {
    pendingRender = { requestId, resolve, reject };
    const message: RenderWorkerRequest = {
      type: "RENDER",
      requestId,
      yamlContent,
      photo: photo ?? null,
    };
    instance.postMessage(message);
  });
}

export function resetRendererWorkerForTests(customWorker?: Worker): void {
  if (pendingRender) {
    const previous = pendingRender;
    pendingRender = null;
    previous.reject(createSupersededError());
  }

  if (worker) {
    worker.onmessage = null;
    worker.onerror = null;
    worker.terminate?.();
  }

  progressListeners.clear();
  nextRequestId = 0;

  if (customWorker) {
    worker = customWorker;
    attachWorkerListeners(worker);
  } else {
    worker = null;
  }
}
