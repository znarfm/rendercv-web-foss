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

export interface RenderOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
}

const DEFAULT_RENDER_TIMEOUT_MS = 60_000;

interface PendingRender {
  requestId: number;
  resolve: (result: RenderResult) => void;
  reject: (err: Error) => void;
  timeoutMs: number;
  timeoutId: ReturnType<typeof setTimeout> | null;
  cleanupAbort: (() => void) | null;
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

function createTimeoutError(timeoutMs: number): Error {
  const seconds = Math.round(timeoutMs / 1000);
  const err = new Error(`Render timed out after ${seconds}s of inactivity.`);
  err.name = "RenderTimeoutError";
  return err;
}

function createAbortError(): Error {
  const err = new Error("Render request was aborted.");
  err.name = "AbortError";
  return err;
}

function terminateWorker(): void {
  const deadWorker = worker;
  worker = null;
  if (deadWorker) {
    deadWorker.onmessage = null;
    deadWorker.onerror = null;
    deadWorker.terminate?.();
  }
}

function clearPendingTimers(pending: PendingRender): void {
  if (pending.timeoutId !== null) {
    clearTimeout(pending.timeoutId);
    pending.timeoutId = null;
  }
  if (pending.cleanupAbort) {
    pending.cleanupAbort();
    pending.cleanupAbort = null;
  }
}

function takePending(): PendingRender | null {
  if (!pendingRender) return null;
  const current = pendingRender;
  pendingRender = null;
  clearPendingTimers(current);
  return current;
}

function armIdleTimeout(pending: PendingRender): void {
  if (pending.timeoutId !== null) {
    clearTimeout(pending.timeoutId);
    pending.timeoutId = null;
  }
  if (pending.timeoutMs <= 0 || !Number.isFinite(pending.timeoutMs)) return;
  pending.timeoutId = setTimeout(() => {
    if (!pendingRender || pendingRender.requestId !== pending.requestId) return;
    const expired = takePending();
    terminateWorker();
    expired?.reject(createTimeoutError(pending.timeoutMs));
  }, pending.timeoutMs);
}

function handleWorkerMessage(event: MessageEvent<RenderWorkerResponse>): void {
  const data = event.data;
  if (!pendingRender || data.requestId !== pendingRender.requestId) {
    return;
  }

  if (data.type === "STATUS_UPDATE") {
    armIdleTimeout(pendingRender);
    emitProgress({
      stage: data.stage,
      message: data.message,
      progress: data.progress,
    });
    return;
  }

  const current = takePending();
  if (!current) return;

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
  terminateWorker();
  const current = takePending();
  current?.reject(new Error(event.message || "Render worker encountered an error."));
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
  try {
    instance.postMessage(message);
  } catch {
    terminateWorker();
  }
}

export function renderCvToPdf(
  yamlContent: string,
  photo?: RenderPhotoAsset | null,
  options?: RenderOptions,
): Promise<RenderResult> {
  if (options?.signal?.aborted) {
    return Promise.reject(createAbortError());
  }

  const instance = getOrCreateWorker();

  const previous = takePending();
  previous?.reject(createSupersededError());

  const requestId = ++nextRequestId;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_RENDER_TIMEOUT_MS;

  return new Promise<RenderResult>((resolve, reject) => {
    const entry: PendingRender = {
      requestId,
      resolve,
      reject,
      timeoutMs,
      timeoutId: null,
      cleanupAbort: null,
    };

    if (options?.signal) {
      const onAbort = () => {
        if (!pendingRender || pendingRender.requestId !== requestId) return;
        const aborted = takePending();
        aborted?.reject(createAbortError());
      };
      options.signal.addEventListener("abort", onAbort, { once: true });
      entry.cleanupAbort = () => options.signal?.removeEventListener("abort", onAbort);
    }

    pendingRender = entry;
    armIdleTimeout(entry);

    const message: RenderWorkerRequest = {
      type: "RENDER",
      requestId,
      yamlContent,
      photo: photo ?? null,
    };
    try {
      instance.postMessage(message);
    } catch (err) {
      const failed = takePending();
      terminateWorker();
      failed?.reject(err instanceof Error ? err : new Error("Failed to send render request."));
    }
  });
}

export function resetRendererWorkerForTests(customWorker?: Worker): void {
  const previous = takePending();
  previous?.reject(createSupersededError());

  terminateWorker();

  progressListeners.clear();
  nextRequestId = 0;

  if (customWorker) {
    worker = customWorker;
    attachWorkerListeners(worker);
  }
}
