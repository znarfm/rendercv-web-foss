import { useState, useRef, useEffect, useCallback } from "react";
import { getNextZoom, getPrevZoom } from "../utils/themeAndZoom";

const ZOOM_STORAGE_KEY = "rendercv_zoom";

function clampZoom(value: number): number {
  return Math.round(Math.min(200, Math.max(50, value)));
}

export function useZoom() {
  const [zoom, setZoom] = useState<number>(() => {
    const saved = localStorage.getItem(ZOOM_STORAGE_KEY);
    return saved ? clampZoom(Number(saved)) : 100;
  });

  const previewScrollRef = useRef<HTMLDivElement | null>(null);

  const updateZoom = useCallback((valOrFn: number | ((prev: number) => number)) => {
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
    updateZoom(100);
  }, [updateZoom]);

  return { zoom, previewScrollRef, zoomIn, zoomOut, resetZoom };
}
