import { useState, useRef, useCallback, useEffect } from "react";
import {
  renderCvToPdf,
  prewarmRenderer,
  onRenderProgress,
  type RenderPhotoAsset,
  type RenderProgress,
} from "@/features/preview/services/cvRenderer";

const RENDER_DEBOUNCE_MS = 400;

export function useCvRenderer() {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [typstSource, setTypstSource] = useState<string | null>(null);
  const [markdownSource, setMarkdownSource] = useState<string | null>(null);
  const [htmlSource, setHtmlSource] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRendered, setLastRendered] = useState<Date | null>(null);
  const [progress, setProgress] = useState<RenderProgress | null>(null);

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
    const unsubscribe = onRenderProgress((nextProgress) => {
      if (mountedRef.current) {
        setProgress(nextProgress);
      }
    });
    prewarmRenderer();

    return () => {
      mountedRef.current = false;
      unsubscribe();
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
      setLoading(true);
      setError(null);

      let superseded = false;
      try {
        const {
          blob,
          typstSource: nextTypst,
          markdownSource: nextMarkdown,
          htmlSource: nextHtml,
        } = await renderCvToPdf(yamlContent, photo);
        if (!mountedRef.current) return;

        const nextUrl = URL.createObjectURL(blob);
        activeUrlsRef.current.add(nextUrl);
        setPdfUrl(nextUrl);
        setTypstSource(nextTypst);
        setMarkdownSource(nextMarkdown);
        setHtmlSource(nextHtml);
        setLastRendered(new Date());
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "RenderSupersededError") {
          superseded = true;
          return;
        }
        if (mountedRef.current) {
          setError(err instanceof Error ? err.message : "Rendering failed");
        }
      } finally {
        if (mountedRef.current && !superseded) {
          setLoading(false);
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

  return {
    pdfUrl,
    typstSource,
    markdownSource,
    htmlSource,
    loading,
    error,
    lastRendered,
    progress,
    scheduleRender,
    releasePdfUrl,
  };
}
