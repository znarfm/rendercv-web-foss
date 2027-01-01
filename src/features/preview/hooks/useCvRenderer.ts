import { useState, useRef, useCallback, useEffect } from "react";
import {
  renderCvToPdf,
  prewarmRenderer,
  type RenderPhotoAsset,
} from "@/features/preview/services/cvRenderer";

const RENDER_DEBOUNCE_MS = 400;

interface RenderArtifact {
  pdfUrl: string;
  typstSource: string | null;
  markdownSource: string | null;
  htmlSource: string | null;
  warnings: string[];
  lastRendered: Date;
}

type RenderState =
  | { status: "idle" }
  | { status: "rendering"; artifact: RenderArtifact | null }
  | { status: "ready"; artifact: RenderArtifact }
  | { status: "error"; artifact: RenderArtifact | null; error: string };

const INITIAL_RENDER_STATE: RenderState = { status: "idle" };

export function useCvRenderer() {
  const [state, setState] = useState<RenderState>(INITIAL_RENDER_STATE);

  const activeUrlsRef = useRef<Set<string>>(new Set());
  const debounceRef = useRef<number | null>(null);
  const mountedRef = useRef<boolean>(true);

  const releasePdfUrl = useCallback((url: string) => {
    if (activeUrlsRef.current.delete(url)) {
      URL.revokeObjectURL(url);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const activeUrls = activeUrlsRef.current;
    prewarmRenderer();

    return () => {
      mountedRef.current = false;
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      for (const url of activeUrls) {
        URL.revokeObjectURL(url);
      }
      activeUrls.clear();
    };
  }, []);

  const executeRender = useCallback(
    async (yamlContent: string, photo?: RenderPhotoAsset | null) => {
      if (!yamlContent.trim()) return;
      setState((prev) => ({
        status: "rendering",
        artifact: prev.status === "idle" ? null : prev.artifact,
      }));

      try {
        const {
          blob,
          typstSource: nextTypst,
          markdownSource: nextMarkdown,
          htmlSource: nextHtml,
          warnings: nextWarnings,
        } = await renderCvToPdf(yamlContent, photo);
        if (!mountedRef.current) return;

        if (nextWarnings.length > 0) {
          console.warn("RenderCV export warnings:", nextWarnings);
        }

        const nextUrl = URL.createObjectURL(blob);
        activeUrlsRef.current.add(nextUrl);
        setState({
          status: "ready",
          artifact: {
            pdfUrl: nextUrl,
            typstSource: nextTypst,
            markdownSource: nextMarkdown,
            htmlSource: nextHtml,
            warnings: nextWarnings,
            lastRendered: new Date(),
          },
        });
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "RenderSupersededError") {
          return;
        }
        if (mountedRef.current) {
          const message = err instanceof Error ? err.message : "Rendering failed";
          setState((prev) => ({
            status: "error",
            artifact: prev.status === "idle" ? null : prev.artifact,
            error: message,
          }));
        }
      }
    },
    [],
  );

  const scheduleRender = useCallback(
    (yaml: string, immediate = false, photo?: RenderPhotoAsset | null) => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }

      if (immediate) {
        void executeRender(yaml, photo);
      } else {
        debounceRef.current = window.setTimeout(() => {
          debounceRef.current = null;
          void executeRender(yaml, photo);
        }, RENDER_DEBOUNCE_MS);
      }
    },
    [executeRender],
  );

  const artifact = state.status === "idle" ? null : state.artifact;

  return {
    pdfUrl: artifact?.pdfUrl ?? null,
    typstSource: artifact?.typstSource ?? null,
    markdownSource: artifact?.markdownSource ?? null,
    htmlSource: artifact?.htmlSource ?? null,
    warnings: artifact?.warnings ?? [],
    loading: state.status === "rendering",
    error: state.status === "error" ? state.error : null,
    lastRendered: artifact?.lastRendered ?? null,
    scheduleRender,
    releasePdfUrl,
  };
}
