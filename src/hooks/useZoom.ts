import { useState, useRef, useEffect, useCallback } from "react";
import { getNextZoom, getPrevZoom } from "@/utils/themeAndZoom";

const ZOOM_STORAGE_KEY = "rendercv_preview_zoom";

function clampZoom(value: number): number {
  return Math.round(Math.min(200, Math.max(50, value)));
}

function readZoomStorage(): string | null {
  try {
    return localStorage.getItem(ZOOM_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeZoomStorage(value: string): void {
  try {
    localStorage.setItem(ZOOM_STORAGE_KEY, value);
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export function useZoom() {
  const [fitWidth, setFitWidth] = useState<boolean>(() => {
    const saved = readZoomStorage();
    return !saved || saved === "fit";
  });

  const [zoom, setZoom] = useState<number>(() => {
    const saved = readZoomStorage();
    if (!saved || saved === "fit") return 100;
    const parsed = Number(saved);
    return Number.isFinite(parsed) ? clampZoom(parsed) : 100;
  });

  const previewScrollRef = useRef<HTMLDivElement | null>(null);

  const updateZoom = useCallback((valOrFn: number | ((prev: number) => number)) => {
    setFitWidth(false);
    setZoom((prev) => {
      const next = typeof valOrFn === "function" ? valOrFn(prev) : valOrFn;
      return clampZoom(next);
    });
  }, []);

  useEffect(() => {
    writeZoomStorage(fitWidth ? "fit" : String(zoom));
  }, [fitWidth, zoom]);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const el = previewScrollRef.current;
      if (!el || !el.contains(e.target as Node)) return;

      if (e.ctrlKey) {
        e.preventDefault();
        const normalizedDelta =
          e.deltaMode === WheelEvent.DOM_DELTA_LINE
            ? e.deltaY * 16
            : e.deltaMode === WheelEvent.DOM_DELTA_PAGE
              ? e.deltaY * 400
              : e.deltaY;
        const delta = Math.max(-10, Math.min(10, normalizedDelta * -0.1));
        updateZoom((curr) => curr + delta);
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => window.removeEventListener("wheel", handleWheel);
  }, [updateZoom]);

  const zoomIn = useCallback(() => {
    updateZoom((curr) => getNextZoom(curr));
  }, [updateZoom]);

  const zoomOut = useCallback(() => {
    updateZoom((curr) => getPrevZoom(curr));
  }, [updateZoom]);

  const resetZoom = useCallback(() => {
    setFitWidth(true);
    setZoom(100);
    writeZoomStorage("fit");
  }, []);

  return { zoom, fitWidth, previewScrollRef, zoomIn, zoomOut, resetZoom };
}
