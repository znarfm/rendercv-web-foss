import type { RefObject } from "react";
import { AlertCircle, CheckCircle2, Minus, Plus } from "lucide-react";
import { PdfPreview } from "@/features/preview/components/PdfPreview";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import type { RenderProgress } from "@/features/preview/services/cvRenderer";

interface PreviewPaneProps {
  previewScrollRef: RefObject<HTMLDivElement | null>;
  pdfUrl: string | null;
  zoom: number;
  fitWidth: boolean;
  loading: boolean;
  error: string | null;
  lastRendered: Date | null;
  progress: RenderProgress | null;
  onReleaseUrl: (url: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
}

export function PreviewPane({
  previewScrollRef,
  pdfUrl,
  zoom,
  fitWidth,
  loading,
  error,
  lastRendered,
  progress,
  onReleaseUrl,
  onZoomIn,
  onZoomOut,
  onResetZoom,
}: PreviewPaneProps) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[var(--preview-bg)]">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-border bg-[var(--bg-header)] px-3 text-xs text-muted-foreground sm:px-4">
        <span className="font-medium">Preview</span>
        <div className="flex items-center gap-2">
          {loading && (
            <Badge variant="secondary" className="gap-1.5 text-[11px] font-medium text-primary">
              <Spinner className="size-3" />
              <span className="max-w-36 truncate sm:max-w-48">
                {progress?.message || "Building PDF..."}
              </span>
            </Badge>
          )}
          {lastRendered && !loading && (
            <Badge
              variant="outline"
              className="gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400"
            >
              <CheckCircle2 className="size-3" />
              {lastRendered.toLocaleTimeString()}
            </Badge>
          )}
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

        {error && (
          <Alert
            variant="destructive"
            className="absolute inset-x-2.5 top-2.5 z-20 w-auto border-destructive/40 bg-card shadow-md"
          >
            <AlertCircle className="size-4" />
            <AlertTitle className="text-xs">Render error</AlertTitle>
            <AlertDescription className="max-h-44 overflow-y-auto font-mono text-xs whitespace-pre-wrap">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {pdfUrl ? (
          <PdfPreview pdfUrl={pdfUrl} zoom={zoom} fitWidth={fitWidth} onReleaseUrl={onReleaseUrl} />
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
          <ButtonGroup className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 touch-manipulation rounded-full border border-border bg-card/90 p-1 shadow-lg backdrop-blur sm:hidden [&>[data-slot]]:rounded-full!">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Zoom out"
              onClick={onZoomOut}
              className="size-10 rounded-full"
            >
              <Minus className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Fit width"
              onClick={onResetZoom}
              className="h-10 min-w-16 rounded-full px-3 text-xs font-semibold tabular-nums"
            >
              {fitWidth ? "Fit" : `${zoom}%`}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Zoom in"
              onClick={onZoomIn}
              className="size-10 rounded-full"
            >
              <Plus className="size-4" />
            </Button>
          </ButtonGroup>
        )}
      </div>
    </div>
  );
}
