import { createZipBlob } from "./zip";
import { downloadBlob, slugifyFilename } from "./download";

type PdfJsModule = typeof import("pdfjs-dist");

let pdfJsPromise: Promise<PdfJsModule> | null = null;

function loadPdfJs(): Promise<PdfJsModule> {
  if (!pdfJsPromise) {
    pdfJsPromise = Promise.all([
      import("pdfjs-dist"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
    ])
      .then(([pdfjs, worker]) => {
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        return pdfjs;
      })
      .catch((error: unknown) => {
        pdfJsPromise = null;
        throw error;
      });
  }
  return pdfJsPromise;
}

function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Failed to encode PDF page as PNG."));
        return;
      }
      void blob
        .arrayBuffer()
        .then((buffer) => resolve(new Uint8Array(buffer)))
        .catch(reject);
    }, "image/png");
  });
}

export async function renderPdfPagesToPng(
  source: string | Uint8Array,
  scale = 2,
): Promise<Uint8Array[]> {
  const pdfjs = await loadPdfJs();
  const loadingTask = pdfjs.getDocument(
    typeof source === "string" ? { url: source } : { data: source },
  );
  const doc = await loadingTask.promise;

  try {
    const pages: Uint8Array[] = [];
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
      const page = await doc.getPage(pageNumber);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      try {
        await page.render({ canvas, viewport }).promise;
        pages.push(await canvasToPngBytes(canvas));
      } finally {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
    return pages;
  } finally {
    void doc.loadingTask.destroy();
  }
}

export async function exportPdfAsPng(
  source: string | Uint8Array,
  title?: string,
  scale = 2,
): Promise<void> {
  const pages = await renderPdfPagesToPng(source, scale);
  if (pages.length === 0) return;

  if (pages.length === 1) {
    const bytes = pages[0];
    const blob = new Blob(
      [bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer],
      { type: "image/png" },
    );
    downloadBlob(blob, slugifyFilename(title, "png", "resume.png"));
    return;
  }

  const baseName = slugifyFilename(title, "png", "resume.png").replace(/\.png$/, "");
  const zipBlob = createZipBlob(
    pages.map((data, index) => ({
      name: `${baseName}_page_${index + 1}.png`,
      data,
    })),
  );
  downloadBlob(zipBlob, `${baseName}_pages.zip`);
}
