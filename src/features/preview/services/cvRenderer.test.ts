import { describe, it, expect, beforeEach, vi } from "vite-plus/test";
import {
  getInitialCvYaml,
  onRenderProgress,
  prewarmRenderer,
  renderCvToPdf,
  resetRendererWorkerForTests,
  type RenderProgress,
} from "./cvRenderer";
import type { RenderWorkerRequest, RenderWorkerResponse } from "./renderProtocol";

type RenderCommand = Extract<RenderWorkerRequest, { type: "RENDER" }>;

class MockWorker {
  onmessage: ((event: MessageEvent<RenderWorkerResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postedMessages: RenderWorkerRequest[] = [];
  terminate = vi.fn<() => void>();

  postMessage(message: RenderWorkerRequest): void {
    this.postedMessages.push(message);
  }

  getRenderMessages(): RenderCommand[] {
    return this.postedMessages.filter((m): m is RenderCommand => m.type === "RENDER");
  }

  emitMessage(data: RenderWorkerResponse): void {
    this.onmessage?.({ data } as MessageEvent<RenderWorkerResponse>);
  }

  emitError(message: string): void {
    this.onerror?.({ message } as ErrorEvent);
  }
}

describe("cvRenderer", () => {
  let mockWorker: MockWorker;

  beforeEach(() => {
    mockWorker = new MockWorker();
    resetRendererWorkerForTests(mockWorker as unknown as Worker);
  });

  it("getInitialCvYaml returns non-empty starter YAML", () => {
    const yaml = getInitialCvYaml();
    expect(yaml.trim().length).toBeGreaterThan(0);
    expect(yaml).toContain("cv:");
  });

  it("prewarmRenderer posts a PREWARM message", () => {
    prewarmRenderer();
    expect(mockWorker.postedMessages).toEqual([{ type: "PREWARM" }]);
  });

  it("onRenderProgress receives STATUS_UPDATE and ready, and unsubscribe works", async () => {
    const events: RenderProgress[] = [];
    const unsubscribe = onRenderProgress((progress) => events.push(progress));

    const promise = renderCvToPdf("cv:\n  name: Jane Doe\n");
    const requestId = mockWorker.getRenderMessages()[0].requestId;

    mockWorker.emitMessage({
      type: "STATUS_UPDATE",
      requestId,
      stage: "generating-typst",
      message: "Generating Typst...",
      progress: 65,
    });
    mockWorker.emitMessage({
      type: "RENDER_SUCCESS",
      requestId,
      pdfBytes: new Uint8Array([37, 80, 68, 70]),
    });

    await promise;

    expect(events).toEqual([
      { stage: "generating-typst", message: "Generating Typst...", progress: 65 },
      { stage: "ready", message: "PDF ready", progress: 100 },
    ]);

    unsubscribe();

    const secondPromise = renderCvToPdf("cv:\n  name: Jane Doe\n");
    const secondRequestId = mockWorker.getRenderMessages()[1].requestId;
    mockWorker.emitMessage({
      type: "STATUS_UPDATE",
      requestId: secondRequestId,
      stage: "compiling-pdf",
      message: "Compiling PDF...",
      progress: 85,
    });
    mockWorker.emitMessage({
      type: "RENDER_SUCCESS",
      requestId: secondRequestId,
      pdfBytes: new Uint8Array([1, 2, 3]),
    });
    await secondPromise;

    expect(events).toHaveLength(2);
  });

  it("renderCvToPdf resolves with a PDF Blob and source exports", async () => {
    const expected = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 55]);
    const promise = renderCvToPdf("cv:\n  name: John Doe\n");
    const requestId = mockWorker.getRenderMessages()[0].requestId;

    mockWorker.emitMessage({
      type: "RENDER_SUCCESS",
      requestId,
      pdfBytes: expected,
      typstSource: "// typst",
      markdownSource: "# John Doe",
      htmlSource: "<h1>John Doe</h1>",
    });

    const { blob, typstSource, markdownSource, htmlSource } = await promise;
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("application/pdf");
    expect(typstSource).toBe("// typst");
    expect(markdownSource).toBe("# John Doe");
    expect(htmlSource).toBe("<h1>John Doe</h1>");
    const actual = new Uint8Array(await blob.arrayBuffer());
    expect(actual).toEqual(expected);
  });

  it("renderCvToPdf forwards optional photo asset and defaults missing photo to null", async () => {
    const first = renderCvToPdf("cv:\n  name: No Photo\n");
    const firstMsg = mockWorker.getRenderMessages()[0];
    expect(firstMsg.photo).toBeNull();
    mockWorker.emitMessage({
      type: "RENDER_SUCCESS",
      requestId: firstMsg.requestId,
      pdfBytes: new Uint8Array([1, 2, 3]),
    });
    await first;

    const photo = { filename: "avatar.png", bytes: new Uint8Array([137, 80, 78, 71]) };
    const second = renderCvToPdf("cv:\n  name: With Photo\n  photo: avatar.png\n", photo);
    const secondMsg = mockWorker.getRenderMessages()[1];
    expect(secondMsg.photo).toEqual(photo);
    mockWorker.emitMessage({
      type: "RENDER_SUCCESS",
      requestId: secondMsg.requestId,
      pdfBytes: new Uint8Array([4, 5, 6]),
    });
    await second;
  });

  it("renderCvToPdf defaults missing optional sources to null", async () => {
    const promise = renderCvToPdf("cv:\n  name: Minimal\n");
    const requestId = mockWorker.getRenderMessages()[0].requestId;

    mockWorker.emitMessage({
      type: "RENDER_SUCCESS",
      requestId,
      pdfBytes: new Uint8Array([1, 2, 3]),
    });

    const { typstSource, markdownSource, htmlSource } = await promise;
    expect(typstSource).toBeNull();
    expect(markdownSource).toBeNull();
    expect(htmlSource).toBeNull();
  });

  it("renderCvToPdf rejects on RENDER_ERROR and worker.onerror", async () => {
    const first = renderCvToPdf("invalid");
    const firstId = mockWorker.getRenderMessages()[0].requestId;
    mockWorker.emitMessage({
      type: "RENDER_ERROR",
      requestId: firstId,
      error: "YAML syntax error",
    });
    await expect(first).rejects.toThrow("YAML syntax error");

    const second = renderCvToPdf("cv:\n  name: Crash\n");
    mockWorker.emitError("Worker crashed");
    await expect(second).rejects.toThrow("Worker crashed");
  });

  it("ignores stale requestId responses and supersedes previous pending render", async () => {
    const first = renderCvToPdf("cv:\n  name: First\n");
    const firstId = mockWorker.getRenderMessages()[0].requestId;

    const second = renderCvToPdf("cv:\n  name: Second\n");
    const secondId = mockWorker.getRenderMessages()[1].requestId;

    await expect(first).rejects.toMatchObject({ name: "RenderSupersededError" });

    // Stale success/status/error messages for firstId must be ignored
    const events: RenderProgress[] = [];
    onRenderProgress((progress) => events.push(progress));
    mockWorker.emitMessage({
      type: "STATUS_UPDATE",
      requestId: firstId,
      stage: "compiling-pdf",
      message: "Stale update",
    });
    mockWorker.emitMessage({
      type: "RENDER_ERROR",
      requestId: firstId,
      error: "Stale error",
    });
    mockWorker.emitMessage({
      type: "RENDER_SUCCESS",
      requestId: firstId,
      pdfBytes: new Uint8Array([0]),
    });

    expect(events).toHaveLength(0);

    const expected = new Uint8Array([9, 8, 7]);
    mockWorker.emitMessage({
      type: "RENDER_SUCCESS",
      requestId: secondId,
      pdfBytes: expected,
    });

    const { blob } = await second;
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(expected);
  });

  it("propagates optional export warnings from RENDER_SUCCESS", async () => {
    const promise = renderCvToPdf("cv:\n  name: Warn Test\n");
    const requestId = mockWorker.getRenderMessages()[0].requestId;

    mockWorker.emitMessage({
      type: "RENDER_SUCCESS",
      requestId,
      pdfBytes: new Uint8Array([1, 2, 3]),
      warnings: ["HTML export generation failed: boom"],
    });

    const result = await promise;
    expect(result.warnings).toEqual(["HTML export generation failed: boom"]);
  });

  it("times out hung renders, terminates the worker, and resets timeout on STATUS_UPDATE", async () => {
    vi.useFakeTimers();
    try {
      const promise = renderCvToPdf("cv:\n  name: Slow\n", null, { timeoutMs: 1000 });
      const requestId = mockWorker.getRenderMessages()[0].requestId;

      vi.advanceTimersByTime(600);
      mockWorker.emitMessage({
        type: "STATUS_UPDATE",
        requestId,
        stage: "compiling-pdf",
        message: "Still working...",
      });

      vi.advanceTimersByTime(600);
      expect(mockWorker.terminate).not.toHaveBeenCalled();

      vi.advanceTimersByTime(450);
      await expect(promise).rejects.toMatchObject({ name: "RenderTimeoutError" });
      expect(mockWorker.terminate).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("rejects with AbortError when signal is pre-aborted or aborted mid-render", async () => {
    const pre = new AbortController();
    pre.abort();
    await expect(
      renderCvToPdf("cv:\n  name: Pre\n", null, { signal: pre.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(mockWorker.getRenderMessages()).toHaveLength(0);

    const active = new AbortController();
    const promise = renderCvToPdf("cv:\n  name: Mid\n", null, { signal: active.signal });
    active.abort();
    await expect(promise).rejects.toMatchObject({ name: "AbortError" });
    expect(mockWorker.terminate).not.toHaveBeenCalled();
  });

  it("terminates worker and rejects cleanly if postMessage throws", async () => {
    mockWorker.postMessage = () => {
      throw new Error("clone failed");
    };
    await expect(renderCvToPdf("cv:\n  name: Boom\n")).rejects.toThrow("clone failed");
    expect(mockWorker.terminate).toHaveBeenCalledTimes(1);
  });
});
