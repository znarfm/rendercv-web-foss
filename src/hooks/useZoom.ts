import { useState, useRef, useEffect, useCallback } from "react";
import { getNextZoom, getPrevZoom } from "../utils/themeAndZoom";

const ZOOM_STORAGE_KEY = "rendercv_preview_zoom";

function clampZoom(value: number): number {
  return Math.round(Math.min(200, Math.max(50, value)));
}

export function useZoom() {
  const [fitWidth, setFitWidth] = useState<boolean>(() => {
    const saved = localStorage.getItem(ZOOM_STORAGE_KEY);
    return !saved || saved === "fit";
  });

  const [zoom, setZoom] = useState<number>(() => {
    const saved = localStorage.getItem(ZOOM_STORAGE_KEY);
    if (!saved || saved === "fit") return 100;
    const parsed = Number(saved);
    return Number.isFinite(parsed) ? clampZoom(parsed) : 100;
  });

  const previewScrollRef = useRef<HTMLDivElement | null>(null);

  const updateZoom = useCallback((valOrFn: number | ((prev: number) => number)) => {
    setFitWidth(false);
    setZoom((prev) => {
      const next = typeof valOrFn === "function" ? valOrFn(prev) : valOrFn;
      const clamped = clampZoom(next);
      localStorage.setItem(ZOOM_STORAGE_KEY, String(clamped));
      return clamped;
    });
  }, []);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const el = previewScrollRef.current;
      if (!el || !el.contains(e.target as Node)) return;

      if (e.ctrlKey) {
        e.preventDefault();
        const delta = e.deltaY * -0.5;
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
    localStorage.setItem(ZOOM_STORAGE_KEY, "fit");
  }, []);

  return { zoom, fitWidth, previewScrollRef, zoomIn, zoomOut, resetZoom };
}
