export type RenderStage =
  | "idle"
  | "loading-runtime"
  | "loading-packages"
  | "generating-typst"
  | "compiling-pdf"
  | "ready";

export interface RenderProgress {
  stage: RenderStage;
  message: string;
  progress?: number;
}

export interface RenderPhotoAsset {
  filename: string;
  bytes: Uint8Array;
}

export type RenderWorkerRequest =
  | {
      type: "PREWARM";
    }
  | {
      type: "RENDER";
      requestId: number;
      yamlContent: string;
      photo?: RenderPhotoAsset | null;
    };

export type RenderWorkerResponse =
  | {
      type: "STATUS_UPDATE";
      requestId: number;
      stage: RenderStage;
      message: string;
      progress?: number;
    }
  | {
      type: "RENDER_SUCCESS";
      requestId: number;
      pdfBytes: Uint8Array;
      typstSource?: string;
      markdownSource?: string;
      htmlSource?: string;
      warnings?: string[];
    }
  | {
      type: "RENDER_ERROR";
      requestId: number;
      error: string;
    };
