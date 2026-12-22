import { useState, useRef, useCallback, useEffect } from "react";
import {
  renderCvToPdf,
  onRenderProgress,
  type RenderProgress,
} from "../services/cvRenderer";

const RENDER_DEBOUNCE_MS = 1500;

export function useCvRenderer() {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRendered, setLastRendered] = useState<Date | null>(null);
  const [progress, setProgress] = useState<RenderProgress | null>(null);

  const pdfUrlRef = useRef<string | null>(null);
  const debounceRef = useRef<number | null>(null);
  const mountedRef = useRef<boolean>(true);

  useEffect(() => {
    mountedRef.current = true;
    const unsubscribe = onRenderProgress((nextProgress) => {
      if (mountedRef.current) {
        setProgress(nextProgress);
      }
    });

    return () => {
      mountedRef.current = false;
      unsubscribe();
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      if (pdfUrlRef.current) {
        URL.revokeObjectURL(pdfUrlRef.current);
        pdfUrlRef.current = null;
      }
    };
  }, []);

  const executeRender = useCallback(async (yamlContent: string) => {
    if (!yamlContent.trim()) return;
    setLoading(true);
    setError(null);

    let superseded = false;
    try {
      const blob = await renderCvToPdf(yamlContent);
      if (!mountedRef.current) return;

      const nextUrl = URL.createObjectURL(blob);
      if (pdfUrlRef.current) {
        URL.revokeObjectURL(pdfUrlRef.current);
      }
      pdfUrlRef.current = nextUrl;
      setPdfUrl(nextUrl);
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
  }, []);

  const scheduleRender = useCallback(
    (yaml: string, immediate = false) => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }

      if (immediate) {
        void executeRender(yaml);
      } else {
        debounceRef.current = window.setTimeout(() => {
          debounceRef.current = null;
          void executeRender(yaml);
        }, RENDER_DEBOUNCE_MS);
      }
    },
    [executeRender]
  );

  return { pdfUrl, loading, error, lastRendered, progress, scheduleRender };
}
