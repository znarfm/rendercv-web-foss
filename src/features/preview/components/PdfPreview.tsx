import React, { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  PDFPageProxy,
  RenderTask,
} from "pdfjs-dist";
import { cn } from "@/lib/utils";
import { type PdfJsModule, loadPdfJs, sanitizePdfLink } from "@/features/preview/utils/pdfJsLoader";
import { getPdfPageScale } from "@/features/preview/utils/pdfViewer";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

interface PdfPreviewProps {
  pdfUrl: string;
  zoom: number;
  fitWidth: boolean;
  onReleaseUrl?: (url: string) => void;
  onPageCountChange?: (count: number) => void;
}

interface PdfPageInfo {
  page: PDFPageProxy;
  width: number;
  height: number;
}

interface LoadedPdf {
  url: string;
  doc: PDFDocumentProxy;
  pages: PdfPageInfo[];
  TextLayer: PdfJsModule["TextLayer"];
}

const MAX_DEVICE_PIXEL_RATIO = 2;
const LAZY_RENDER_ROOT_MARGIN = "600px 0px";

interface PdfPageViewProps {
  pageInfo: PdfPageInfo;
  pageNumber: number;
  totalPages: number;
  scale: number;
  scrollRootRef: React.RefObject<HTMLDivElement | null>;
  TextLayerClass: PdfJsModule["TextLayer"];
}

interface PdfLinkRect {
  href: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

const PdfPageView: React.FC<PdfPageViewProps> = ({
  pageInfo,
  pageNumber,
  totalPages,
  scale,
  scrollRootRef,
  TextLayerClass,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === "undefined");
  const [rendered, setRendered] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [links, setLinks] = useState<PdfLinkRect[]>([]);

  useEffect(() => {
    if (visible) return;
    const node = wrapperRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      {
        root: scrollRootRef.current,
        rootMargin: LAZY_RENDER_ROOT_MARGIN,
        threshold: 0.01,
      },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [scrollRootRef, visible]);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO);
    const viewport = pageInfo.page.getViewport({ scale: scale * dpr });
    const offscreen = document.createElement("canvas");
    offscreen.width = Math.max(1, Math.ceil(viewport.width));
    offscreen.height = Math.max(1, Math.ceil(viewport.height));

    let cancelled = false;
    let renderTask: RenderTask;
    try {
      renderTask = pageInfo.page.render({ canvas: offscreen, viewport });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to render page.";
      queueMicrotask(() => {
        if (!cancelled) setRenderError(message);
      });
      return () => {
        cancelled = true;
      };
    }

    void renderTask.promise
      .then(() => {
        if (cancelled) return;
        canvas.width = offscreen.width;
        canvas.height = offscreen.height;
        const context = canvas.getContext("2d");
        if (!context) {
          setRenderError("Canvas 2D context unavailable.");
          return;
        }
        context.drawImage(offscreen, 0, 0);
        setRenderError(null);
        setRendered(true);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof Error && error.name === "RenderingCancelledException") return;
        setRenderError(error instanceof Error ? error.message : "Failed to render page.");
      });

    return () => {
      cancelled = true;
      renderTask.cancel();
    };
  }, [pageInfo, retryNonce, scale, visible]);

  useEffect(() => {
    if (!visible) return;
    const container = textLayerRef.current;
    if (!container) return;

    const viewport = pageInfo.page.getViewport({ scale });
    let cancelled = false;
    let textLayer: InstanceType<PdfJsModule["TextLayer"]> | null = null;

    container.replaceChildren();
    void (async () => {
      try {
        textLayer = new TextLayerClass({
          textContentSource: pageInfo.page.streamTextContent({
            includeMarkedContent: true,
            disableNormalization: true,
          }),
          container,
          viewport,
        });
        await textLayer.render();
        if (cancelled) {
          textLayer.cancel();
        }
      } catch (error: unknown) {
        if (cancelled) return;
        if (error instanceof Error && error.name === "AbortException") return;
      }
    })();

    return () => {
      cancelled = true;
      textLayer?.cancel();
    };
  }, [TextLayerClass, pageInfo, scale, visible]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    const baseViewport = pageInfo.page.getViewport({ scale: 1 });

    void pageInfo.page
      .getAnnotations()
      .then((annotations) => {
        if (cancelled) return;
        const nextLinks: PdfLinkRect[] = [];
        for (const annotation of annotations) {
          if (annotation.subtype !== "Link" || !annotation.url) continue;
          const href = sanitizePdfLink(annotation.url);
          if (!href) continue;
          const [x1, y1] = baseViewport.convertToViewportPoint(
            annotation.rect[0],
            annotation.rect[1],
          );
          const [x2, y2] = baseViewport.convertToViewportPoint(
            annotation.rect[2],
            annotation.rect[3],
          );
          const left = Math.min(x1, x2);
          const top = Math.min(y1, y2);
          const width = Math.abs(x2 - x1);
          const height = Math.abs(y2 - y1);
          if (width <= 0 || height <= 0) continue;
          nextLinks.push({ href, left, top, width, height });
        }
        setLinks(nextLinks);
      })
      .catch(() => {
        if (!cancelled) setLinks([]);
      });

    return () => {
      cancelled = true;
    };
  }, [pageInfo, visible]);

  return (
    <article
      ref={wrapperRef}
      aria-label={`PDF page ${pageNumber} of ${totalPages}`}
      aria-busy={!rendered && !renderError}
      className="relative shrink-0 overflow-hidden rounded-sm bg-white shadow-(--paper-shadow) ring-1 ring-black/5 [contain:layout_style_paint] dark:ring-white/10"
      style={
        {
          width: pageInfo.width * scale,
          height: pageInfo.height * scale,
          "--total-scale-factor": scale,
          "--scale-round-x": "1px",
          "--scale-round-y": "1px",
        } as React.CSSProperties
      }
    >
      {!rendered && !renderError && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-br from-white via-slate-100 to-white"
        />
      )}
      {renderError && (
        <div
          role="alert"
          className="absolute inset-0 z-[3] flex flex-col items-center justify-center gap-2 bg-white/95 p-4 text-center text-slate-900"
        >
          <AlertCircle className="size-4 text-destructive" aria-hidden="true" />
          <p className="text-xs font-medium">Page {pageNumber} failed to render</p>
          <p className="max-w-[260px] text-xs break-words text-slate-600">{renderError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="max-lg:h-9"
            onClick={() => {
              setRenderError(null);
              setRendered(false);
              setRetryNonce((n) => n + 1);
            }}
          >
            <RotateCcw className="size-3.5" />
            Retry
          </Button>
        </div>
      )}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn(
          "block size-full transition-opacity duration-150",
          rendered ? "opacity-100" : "opacity-0",
        )}
      />
      <div ref={textLayerRef} className="pdf-text-layer" />
      {links.map((link, index) => {
        const isExternal = link.href.startsWith("http");
        return (
          <a
            key={`${link.href}-${index}`}
            href={link.href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            aria-label={`Open link ${link.href}`}
            className="absolute z-[2] rounded-sm transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:outline-none"
            style={{
              left: link.left * scale,
              top: link.top * scale,
              width: link.width * scale,
              height: link.height * scale,
            }}
          />
        );
      })}
    </article>
  );
};

const PdfPreviewComponent: React.FC<PdfPreviewProps> = ({
  pdfUrl,
  zoom,
  fitWidth,
  onReleaseUrl,
  onPageCountChange,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [loaded, setLoaded] = useState<LoadedPdf | null>(null);
  const [loadError, setLoadError] = useState<{ url: string; message: string } | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const activeDocRef = useRef<PDFDocumentProxy | null>(null);
  const previousDocRef = useRef<PDFDocumentProxy | null>(null);
  const loadedUrlRef = useRef<string | null>(null);
  const pendingUrlRef = useRef<string | null>(null);
  const pendingScrollRef = useRef<{ top: number; left: number } | null>(null);
  const onPageCountChangeRef = useRef(onPageCountChange);

  useEffect(() => {
    onPageCountChangeRef.current = onPageCountChange;
  }, [onPageCountChange]);

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    let rafId: number | null = null;
    const measure = () => {
      const styles = getComputedStyle(element);
      const horizontalPadding = parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
      const nextWidth = Math.max(0, Math.round(element.clientWidth - horizontalPadding));
      setAvailableWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    };

    const scheduleMeasure = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        measure();
      });
    };

    measure();
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(element);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | null = null;
    let resolvedDoc: PDFDocumentProxy | null = null;

    const pendingUrl = pendingUrlRef.current;
    if (pendingUrl && pendingUrl !== pdfUrl && pendingUrl !== loadedUrlRef.current) {
      onReleaseUrl?.(pendingUrl);
    }
    pendingUrlRef.current = pdfUrl;

    void (async () => {
      try {
        const pdfjs = await loadPdfJs();
        if (cancelled) return;

        loadingTask = pdfjs.getDocument({ url: pdfUrl });
        const doc = await loadingTask.promise;
        resolvedDoc = doc;
        if (cancelled) {
          void doc.loadingTask.destroy();
          return;
        }

        const pages = await Promise.all(
          Array.from({ length: doc.numPages }, async (_, index) => {
            const page = await doc.getPage(index + 1);
            const viewport = page.getViewport({ scale: 1 });
            return { page, width: viewport.width, height: viewport.height };
          }),
        );
        if (cancelled) {
          void doc.loadingTask.destroy();
          return;
        }

        if (pendingUrlRef.current === pdfUrl) pendingUrlRef.current = null;

        const previousUrl = loadedUrlRef.current;
        loadedUrlRef.current = pdfUrl;
        previousDocRef.current = activeDocRef.current;
        activeDocRef.current = doc;

        const scrollElement = scrollRef.current;
        pendingScrollRef.current = scrollElement
          ? { top: scrollElement.scrollTop, left: scrollElement.scrollLeft }
          : null;

        setLoaded({ url: pdfUrl, doc, pages, TextLayer: pdfjs.TextLayer });
        onPageCountChangeRef.current?.(doc.numPages);
        if (previousUrl && previousUrl !== pdfUrl) {
          onReleaseUrl?.(previousUrl);
        }
      } catch (error: unknown) {
        if (cancelled) return;
        if (!activeDocRef.current) {
          onPageCountChangeRef.current?.(0);
        }
        setLoadError({
          url: pdfUrl,
          message: error instanceof Error ? error.message : "Failed to load PDF preview.",
        });
      }
    })();

    return () => {
      cancelled = true;
      if (loadingTask && !resolvedDoc) {
        void loadingTask.destroy();
      }
    };
  }, [pdfUrl, onReleaseUrl, retryNonce]);

  useEffect(() => {
    if (!loaded) return;
    const previousDoc = previousDocRef.current;
    previousDocRef.current = null;
    if (previousDoc) {
      void previousDoc.loadingTask.destroy();
    }
  }, [loaded]);

  useLayoutEffect(() => {
    if (!loaded) return;
    const position = pendingScrollRef.current;
    const element = scrollRef.current;
    pendingScrollRef.current = null;
    if (!position || !element) return;
    element.scrollTop = position.top;
    element.scrollLeft = position.left;
  }, [loaded]);

  useEffect(() => {
    return () => {
      onPageCountChangeRef.current?.(0);
      const doc = activeDocRef.current;
      activeDocRef.current = null;
      if (doc) {
        void doc.loadingTask.destroy();
      }
    };
  }, []);

  const pages = loaded?.pages ?? [];
  const currentLoadError = loadError?.url === pdfUrl ? loadError.message : null;
  const handleRetryLoad = () => {
    setLoadError(null);
    setRetryNonce((n) => n + 1);
  };

  return (
    <>
      {currentLoadError && loaded && (
        <Alert
          variant="destructive"
          className="absolute inset-x-2.5 top-2.5 z-20 w-auto border-destructive/40 bg-card shadow-md"
        >
          <AlertCircle className="size-4" />
          <AlertTitle className="flex items-center justify-between gap-2 text-xs">
            <span>Failed to load PDF preview</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              className="text-xs max-lg:h-9 max-lg:px-3"
              onClick={handleRetryLoad}
            >
              <RotateCcw className="size-3.5" />
              Retry
            </Button>
          </AlertTitle>
          <AlertDescription className="text-xs break-words">{currentLoadError}</AlertDescription>
        </Alert>
      )}
      <section
        ref={scrollRef}
        aria-label="PDF preview"
        className="absolute inset-0 flex flex-col overflow-auto overscroll-contain px-3 pt-3 pb-20 [scrollbar-gutter:stable] sm:p-6"
      >
        {currentLoadError && !loaded ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <Alert variant="destructive" className="max-w-sm">
              <AlertCircle className="size-4" />
              <AlertTitle>Failed to load PDF preview</AlertTitle>
              <AlertDescription className="flex flex-col gap-3">
                <p className="text-xs break-words">{currentLoadError}</p>
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="max-lg:h-9"
                    onClick={handleRetryLoad}
                  >
                    <RotateCcw className="size-3.5" />
                    Retry
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          </div>
        ) : !loaded ? (
          <div className="flex flex-1 items-center justify-center">
            <Spinner className="size-5 text-muted-foreground" />
          </div>
        ) : (
          <div className="mx-auto flex min-w-max flex-col items-center gap-3 sm:gap-5">
            {pages.map((pageInfo, index) => (
              <PdfPageView
                key={index}
                pageInfo={pageInfo}
                pageNumber={index + 1}
                totalPages={pages.length}
                scale={getPdfPageScale({
                  pageWidth: pageInfo.width,
                  availableWidth,
                  fitWidth,
                  zoom,
                })}
                scrollRootRef={scrollRef}
                TextLayerClass={loaded.TextLayer}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
};

export const PdfPreview = memo(PdfPreviewComponent);
