import { useState, useRef, useCallback, useEffect } from "react";

const SPLIT_STORAGE_KEY = "rendercv_split";

export function useSplitPane() {
  const [leftSplit, setLeftSplit] = useState<number>(() => {
    const saved = localStorage.getItem(SPLIT_STORAGE_KEY);
    return saved ? Number(saved) : 50;
  });

  const isDragging = useRef<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const startResizing = useCallback(() => {
    cleanupRef.current?.();

    isDragging.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const newPercent = ((e.clientX - rect.left) / rect.width) * 100;
      if (newPercent >= 25 && newPercent <= 75) {
        setLeftSplit(newPercent);
        localStorage.setItem(SPLIT_STORAGE_KEY, String(newPercent));
      }
    };

    const cleanup = () => {
      isDragging.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", cleanup);
      cleanupRef.current = null;
    };

    cleanupRef.current = cleanup;
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", cleanup);
  }, []);

  return { leftSplit, containerRef, startResizing };
}
