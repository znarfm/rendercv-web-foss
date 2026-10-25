// @ts-ignore
import { describe, it, expect, beforeEach, afterEach, mock } from "bun:test";
import {
  renderCvToPdf,
  onRenderProgress,
  getInitialCvYaml,
  type RenderProgress,
  resetRendererWorkerForTests,
} from "./cvRenderer";

describe("cvRenderer service seam", () => {
  beforeEach(() => {
    resetRendererWorkerForTests();
  });

  afterEach(() => {
    resetRendererWorkerForTests();
  });

  it("provides initial starter CV YAML synchronously without network request", () => {
    const starter = getInitialCvYaml();
    expect(typeof starter).toBe("string");
    expect(starter.includes("cv:")).toBe(true);
    expect(starter.includes("design:")).toBe(true);
  });

  it("dispatches render request to worker and returns compiled PDF blob", async () => {
    const mockWorker = {
      postMessage: mock((_data: any) => {
        setTimeout(() => {
          if (mockWorker.onmessage) {
            mockWorker.onmessage({
              data: {
                type: "RENDER_SUCCESS",
                pdfBlob: new Blob(["%PDF-1.4 test content"], { type: "application/pdf" }),
              },
            });
          }
        }, 10);
      }),
      terminate: mock(() => {}),
      onmessage: null as any,
      onerror: null as any,
    };

    resetRendererWorkerForTests(mockWorker as any);

    const blob = await renderCvToPdf("cv:\n  name: Test User");
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("application/pdf");
    expect(mockWorker.postMessage).toHaveBeenCalled();
  });

  it("notifies progress subscribers across state transitions", async () => {
    const mockWorker = {
      postMessage: mock((_data: any) => {
        setTimeout(() => {
          mockWorker.onmessage?.({
            data: {
              type: "STATUS_UPDATE",
              progress: { stage: "loading-runtime", message: "Loading Pyodide runtime..." },
            },
          });
          mockWorker.onmessage?.({
            data: {
              type: "STATUS_UPDATE",
              progress: { stage: "compiling-pdf", message: "Compiling Typst to PDF..." },
            },
          });
          mockWorker.onmessage?.({
            data: {
              type: "RENDER_SUCCESS",
              pdfBlob: new Blob(["%PDF-1.4"], { type: "application/pdf" }),
            },
          });
        }, 10);
      }),
      terminate: mock(() => {}),
      onmessage: null as any,
      onerror: null as any,
    };

    resetRendererWorkerForTests(mockWorker as any);

    const progressUpdates: RenderProgress[] = [];
    const unsubscribe = onRenderProgress((p) => {
      progressUpdates.push(p);
    });

    await renderCvToPdf("cv:\n  name: Test User");
    unsubscribe();

    expect(progressUpdates.some((p) => p.stage === "loading-runtime")).toBe(true);
    expect(progressUpdates.some((p) => p.stage === "compiling-pdf")).toBe(true);
    expect(progressUpdates.some((p) => p.stage === "ready")).toBe(true);
  });

  it("rejects with clean error when worker encounters syntax or compilation error", async () => {
    const mockWorker = {
      postMessage: mock((_data: any) => {
        setTimeout(() => {
          mockWorker.onmessage?.({
            data: {
              type: "RENDER_ERROR",
              error: "RenderCV validation error: missing required key 'name'",
            },
          });
        }, 10);
      }),
      terminate: mock(() => {}),
      onmessage: null as any,
      onerror: null as any,
    };

    resetRendererWorkerForTests(mockWorker as any);

    expect(renderCvToPdf("cv: invalid")).rejects.toThrow(
      "RenderCV validation error: missing required key 'name'"
    );
  });
});
