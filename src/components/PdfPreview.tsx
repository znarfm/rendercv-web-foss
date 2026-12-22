import React, { useState, useEffect, useRef } from "react";

interface PdfPreviewProps {
  pdfUrl: string;
  viewParam: string;
  onReleaseUrl?: (url: string) => void;
}

const PAINT_SETTLE_MS = 120;

const frameStyle: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  border: "none",
};

export const PdfPreview: React.FC<PdfPreviewProps> = ({ pdfUrl, viewParam, onReleaseUrl }) => {
  const targetSrc = `${pdfUrl}#toolbar=0&navpanes=0&${viewParam}`;
  const [displayed, setDisplayed] = useState<{ url: string; src: string }>({
    url: pdfUrl,
    src: targetSrc,
  });

  const settleTimerRef = useRef<number | null>(null);
  const prevTargetUrlRef = useRef<string>(pdfUrl);
  const isSwapping = targetSrc !== displayed.src;

  useEffect(() => {
    const prevTargetUrl = prevTargetUrlRef.current;
    prevTargetUrlRef.current = pdfUrl;
    if (prevTargetUrl !== pdfUrl && prevTargetUrl !== displayed.url) {
      onReleaseUrl?.(prevTargetUrl);
    }
  }, [pdfUrl, displayed.url, onReleaseUrl]);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };
  }, [targetSrc]);

  const handlePendingLoad = () => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    const nextUrl = pdfUrl;
    const nextSrc = targetSrc;
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      setDisplayed((prev) => {
        if (prev.url !== nextUrl) {
          onReleaseUrl?.(prev.url);
        }
        return { url: nextUrl, src: nextSrc };
      });
    }, PAINT_SETTLE_MS);
  };

  return (
    <>
      <iframe
        key={displayed.src}
        src={displayed.src}
        title="RenderCV Preview"
        style={{ ...frameStyle, zIndex: 1, opacity: 1 }}
      />
      {isSwapping && (
        <iframe
          key={targetSrc}
          src={targetSrc}
          title="RenderCV Preview Loading"
          aria-hidden="true"
          tabIndex={-1}
          onLoad={handlePendingLoad}
          style={{ ...frameStyle, zIndex: 0, opacity: 0, pointerEvents: "none" }}
        />
      )}
    </>
  );
};
