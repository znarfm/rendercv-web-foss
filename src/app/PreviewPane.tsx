import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  FileCode2,
  Minus,
  Plus,
  Printer,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PdfPreview } from "@/features/preview/components/PdfPreview";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { onRenderProgress, type RenderProgress } from "@/features/preview/services/cvRenderer";

interface PreviewPaneProps {
  previewScrollRef: RefObject<HTMLDivElement | null>;
  pdfUrl: string | null;
  zoom: number;
  fitWidth: boolean;
  loading: boolean;
  error: string | null;
  lastRendered: Date | null;
  onReleaseUrl: (url: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onOpenYaml?: () => void;
}

export function PreviewPane({
  previewScrollRef,
  pdfUrl,
  zoom,
  fitWidth,
  loading,
  error,
  lastRendered,
  onReleaseUrl,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onOpenYaml,
}: PreviewPaneProps) {
  const [progress, setProgress] = useState<RenderProgress | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [copiedError, setCopiedError] = useState(false);
  const [dismissedError, setDismissedError] = useState<string | null>(null);
  const isErrorDismissed = Boolean(error && dismissedError === error);

  useEffect(() => {
    return onRenderProgress(setProgress);
  }, []);
  const printIframeRef = useRef<HTMLIFrameElement | null>(null);
  const printCleanupTimerRef = useRef<number | null>(null);
  const copyResetTimerRef = useRef<number | null>(null);

  const cleanupPrintIframe = useCallback(() => {
    if (printCleanupTimerRef.current !== null) {
      window.clearTimeout(printCleanupTimerRef.current);
      printCleanupTimerRef.current = null;
    }
    if (printIframeRef.current) {
      printIframeRef.current.remove();
      printIframeRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupPrintIframe();
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
    };
  }, [cleanupPrintIframe]);

  const handlePrint = useCallback(() => {
    if (!pdfUrl) return;
    cleanupPrintIframe();

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.setAttribute("aria-hidden", "true");
    iframe.src = pdfUrl;
    printIframeRef.current = iframe;

    const scheduleCleanup = () => {
      if (printCleanupTimerRef.current !== null) {
        window.clearTimeout(printCleanupTimerRef.current);
      }
      printCleanupTimerRef.current = window.setTimeout(cleanupPrintIframe, 60_000);
    };

    iframe.onload = () => {
      try {
        const win = iframe.contentWindow;
        if (!win) {
          cleanupPrintIframe();
          return;
        }
        win.addEventListener("afterprint", cleanupPrintIframe, { once: true });
        win.focus();
        win.print();
        scheduleCleanup();
      } catch {
        toast.error("Unable to print PDF");
        cleanupPrintIframe();
      }
    };

    document.body.appendChild(iframe);
  }, [cleanupPrintIframe, pdfUrl]);

  const handleCopyError = useCallback(async () => {
    if (!error) return;
    try {
      await navigator.clipboard.writeText(error);
      setCopiedError(true);
      toast.success("Error copied to clipboard");
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
      copyResetTimerRef.current = window.setTimeout(() => setCopiedError(false), 2000);
    } catch {
      toast.error("Failed to copy error");
    }
  }, [error]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[var(--preview-bg)]">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-border bg-[var(--bg-header)] px-3 text-xs text-muted-foreground sm:px-4">
        <div className="flex items-center gap-2">
          <span className="font-medium">Preview</span>
          {pdfUrl && pageCount > 0 && (
            <Badge variant="outline" className="text-[11px] font-medium tabular-nums">
              {pageCount} {pageCount === 1 ? "page" : "pages"}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <output aria-live="polite" aria-atomic="true" className="flex items-center">
            {loading && (
              <Badge variant="secondary" className="gap-1.5 text-[11px] font-medium text-primary">
                <Spinner className="size-3" aria-hidden="true" />
                <span className="max-w-36 truncate sm:max-w-48">
                  {progress?.message || "Building PDF..."}
                </span>
              </Badge>
            )}
            {lastRendered && !loading && (
              <Badge
                variant="outline"
                className="gap-1 text-[11px] font-medium text-success"
                title={`Last rendered ${lastRendered.toLocaleString()}`}
              >
                <CheckCircle2 className="size-3" />
                <span>Rendered</span>
                <span className="tabular-nums">
                  {lastRendered.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </Badge>
            )}
          </output>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={!pdfUrl}
            aria-label="Print PDF"
            title="Print PDF"
            onClick={handlePrint}
            className="text-muted-foreground hover:text-foreground"
          >
            <Printer className="size-3.5" />
          </Button>
        </div>
      </div>

      <div
        ref={previewScrollRef}
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden"
      >
        {loading && pdfUrl && (
          <Progress
            value={progress?.progress ?? null}
            className="pointer-events-none absolute inset-x-0 top-0 z-30 gap-0 [&_[data-slot=progress-track]]:h-0.5 [&_[data-slot=progress-track]]:rounded-none"
          />
        )}

        {error && !isErrorDismissed && (
          <Alert
            variant="destructive"
            className="absolute inset-x-2.5 top-2.5 z-20 w-auto border-destructive/40 bg-card shadow-md motion-safe:animate-in motion-safe:duration-150 motion-safe:ease-out motion-safe:fade-in-0 motion-safe:slide-in-from-top-1 motion-reduce:animate-in motion-reduce:duration-100 motion-reduce:fade-in-0"
          >
            <AlertCircle className="size-4" />
            <AlertTitle className="flex items-center justify-between gap-2 text-xs">
              <span>Render error</span>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="text-xs max-lg:h-9 max-lg:px-3"
                  onClick={() => void handleCopyError()}
                >
                  {copiedError ? <Check /> : <Copy />}
                  {copiedError ? "Copied" : "Copy error"}
                </Button>
                {onOpenYaml && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="text-xs max-lg:h-9 max-lg:px-3"
                    onClick={onOpenYaml}
                  >
                    <FileCode2 />
                    Open YAML
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Dismiss error"
                  title="Dismiss error"
                  className="max-lg:size-9"
                  onClick={() => setDismissedError(error)}
                >
                  <X />
                </Button>
              </div>
            </AlertTitle>
            <AlertDescription className="max-h-44 overflow-y-auto font-mono text-xs whitespace-pre-wrap">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {error && isErrorDismissed && (
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="absolute top-2.5 right-2.5 z-20 border-destructive/40 bg-card text-destructive shadow-md hover:bg-destructive/10 max-lg:h-9 max-lg:px-3"
            onClick={() => setDismissedError(null)}
          >
            <AlertCircle className="size-3.5" />
            Render error
          </Button>
        )}

        {pdfUrl ? (
          <PdfPreview
            pdfUrl={pdfUrl}
            zoom={zoom}
            fitWidth={fitWidth}
            onReleaseUrl={onReleaseUrl}
            onPageCountChange={setPageCount}
          />
        ) : (
          <div className="flex w-full max-w-xs flex-col items-center gap-3 px-6 text-center text-sm text-muted-foreground">
            {loading ? (
              <>
                <Spinner className="size-5 text-primary" />
                <span>{progress?.message || "Generating initial PDF preview..."}</span>
                <Progress value={progress?.progress ?? null} className="w-full gap-0" />
              </>
            ) : (
              <span>No preview available</span>
            )}
          </div>
        )}

        {pdfUrl && (
          <ButtonGroup className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 touch-manipulation rounded-full border border-border bg-card/90 p-1 shadow-lg backdrop-blur lg:hidden [&>[data-slot]]:rounded-full!">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Zoom out"
              onClick={onZoomOut}
              className="size-11 rounded-full"
            >
              <Minus className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Fit width"
              onClick={onResetZoom}
              className="h-11 min-w-16 rounded-full px-3 text-xs font-semibold tabular-nums"
            >
              {fitWidth ? "Fit" : `${zoom}%`}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Zoom in"
              onClick={onZoomIn}
              className="size-11 rounded-full"
            >
              <Plus className="size-4" />
            </Button>
          </ButtonGroup>
        )}
      </div>
    </div>
  );
}
