import { Suspense, lazy, useState, useEffect, useMemo, useRef } from "react";
import { formatForDisplay, useHotkey, useHotkeys } from "@tanstack/react-hotkeys";
import { toast } from "sonner";
import {
  Download,
  ChevronDown,
  AlertCircle,
  CheckCircle2,
  PanelLeft,
  Sun,
  Moon,
  Monitor,
  Minus,
  Plus,
  Undo2,
  Redo2,
  FileEdit,
  Eye,
  MoreVertical,
  FileText,
  FileCode,
  FileCode2,
  FileType,
  Code2,
  Image,
  Search,
} from "lucide-react";
import { Sidebar } from "./components/Sidebar";
import { VisualEditor } from "./components/VisualEditor";
import { PdfPreview } from "./components/PdfPreview";

const CommandPalette = lazy(() =>
  import("./components/CommandPalette").then((m) => ({ default: m.CommandPalette })),
);
import {
  yamlToModel,
  modelToYaml,
  mergeSplitYaml,
  type RenderCVFormModel,
  type EditorTab,
} from "./utils/yamlAdapter";
import { slugifyFilename, downloadBlob, downloadText, downloadUrl } from "./utils/download";
import { createZipBlob } from "./utils/zip";
import { exportPdfAsPng } from "./utils/pdfExport";
import {
  ACCEPTED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  deleteResumePhoto,
  loadResumePhoto,
  sanitizePhotoFilename,
  saveResumePhoto,
  type StoredPhoto,
} from "./utils/photoStorage";
import { useTheme } from "./hooks/useTheme";
import { useZoom } from "./hooks/useZoom";
import { useResumes } from "./hooks/useResumes";
import { useCvRenderer } from "./hooks/useCvRenderer";
import { useIsMobile } from "./hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Kbd } from "@/components/ui/kbd";
import { Toaster } from "@/components/ui/sonner";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";

export default function App() {
  const isMobile = useIsMobile();
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem("rendercv_sidebar_collapsed") === "true";
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [mobileTab, setMobileTab] = useState<"editor" | "preview">("editor");
  const [commandOpen, setCommandOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<EditorTab>("CV");
  const [viewMode, setViewMode] = useState<"form" | "yaml">("form");
  const [exportingPng, setExportingPng] = useState<boolean>(false);
  const [activePhoto, setActivePhoto] = useState<{
    resumeId: string;
    photo: StoredPhoto | null;
    previewUrl: string | null;
  }>({ resumeId: "", photo: null, previewUrl: null });
  const activePhotoRef = useRef<StoredPhoto | null>(null);
  const photoPreviewUrlRef = useRef<string | null>(null);

  const { themeMode, effectiveTheme, setThemeMode } = useTheme();
  const { zoom, fitWidth, previewScrollRef, zoomIn, zoomOut, resetZoom } = useZoom();
  const {
    resumes,
    activeResumeId,
    activeResume,
    selectResume,
    createResume,
    importResume,
    duplicateResume,
    renameResume,
    deleteResume,
    updateActiveYaml,
  } = useResumes();
  const {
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
  } = useCvRenderer();

  const parsedForm = useMemo(
    () => (activeResume ? yamlToModel(activeResume.yaml) : { model: null, error: null }),
    [activeResume],
  );
  const formModel = parsedForm.model;

  const [tabWarning, setTabWarning] = useState<{
    resumeId: string;
    warning: string | null;
  }>({ resumeId: activeResumeId, warning: null });
  const syncWarning =
    (tabWarning.resumeId === activeResumeId ? tabWarning.warning : null) ?? parsedForm.error;

  const setSyncWarning = (warning: string | null) => {
    setTabWarning((prev) =>
      prev.resumeId === activeResumeId && prev.warning === warning
        ? prev
        : { resumeId: activeResumeId, warning },
    );
  };

  const toggleSidebar = () => {
    if (isMobile) {
      setMobileSidebarOpen((prev) => !prev);
      return;
    }
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("rendercv_sidebar_collapsed", String(next));
      return next;
    });
  };

  const handleSelectResume = (id: string) => {
    selectResume(id);
    if (isMobile) {
      setMobileSidebarOpen(false);
    }
  };

  const handleCreateResume = () => {
    createResume();
    if (isMobile) {
      setMobileSidebarOpen(false);
    }
  };

  const handleImportResume = (title: string, yaml: string) => {
    if (formModel) {
      const result = mergeSplitYaml(formModel, yaml);
      if (result.kind === "split") {
        handleFormChange(result.model);
        toast.success(`Merged "${title}.yaml" into current resume`);
        if (isMobile) {
          setMobileSidebarOpen(false);
        }
        return;
      }
      if (result.kind === "error") {
        setSyncWarning(result.error);
        toast.error(`Failed to import "${title}.yaml"`, { description: result.error });
        if (isMobile) {
          setMobileSidebarOpen(false);
        }
        return;
      }
    }
    importResume(title, yaml);
    toast.success(`Imported "${title}"`);
    if (isMobile) {
      setMobileSidebarOpen(false);
    }
  };

  // Load local photo from IndexedDB and trigger immediate render when switching active resume
  useEffect(() => {
    if (!activeResume) return;
    let cancelled = false;
    const resumeId = activeResumeId;
    const yaml = activeResume.yaml;

    void loadResumePhoto(resumeId)
      .catch(() => null)
      .then((loaded) => {
        if (cancelled) return;
        if (photoPreviewUrlRef.current) {
          URL.revokeObjectURL(photoPreviewUrlRef.current);
          photoPreviewUrlRef.current = null;
        }
        const previewUrl = loaded
          ? URL.createObjectURL(new Blob([loaded.bytes.slice()], { type: loaded.mimeType }))
          : null;
        photoPreviewUrlRef.current = previewUrl;
        activePhotoRef.current = loaded;
        setActivePhoto({ resumeId, photo: loaded, previewUrl });
        scheduleRender(yaml, true, loaded);
      });

    return () => {
      cancelled = true;
    };
    // Intentionally keyed on activeResumeId so in-place form edits don't skip debounce
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeResumeId, scheduleRender]);

  useEffect(() => {
    return () => {
      if (photoPreviewUrlRef.current) {
        URL.revokeObjectURL(photoPreviewUrlRef.current);
        photoPreviewUrlRef.current = null;
      }
    };
  }, []);

  const [history, setHistory] = useState<{
    resumeId: string;
    past: RenderCVFormModel[];
    future: RenderCVFormModel[];
  }>({ resumeId: activeResumeId, past: [], future: [] });

  const currentHistory =
    history.resumeId === activeResumeId
      ? history
      : { resumeId: activeResumeId, past: [], future: [] };

  const applyModelUpdate = (
    updatedModel: RenderCVFormModel,
    photoOverride?: StoredPhoto | null,
  ) => {
    setTabWarning((prev) =>
      prev.resumeId === activeResumeId && prev.warning === null
        ? prev
        : { resumeId: activeResumeId, warning: null },
    );
    const newYaml = modelToYaml(updatedModel);
    updateActiveYaml(newYaml);
    const photoToRender = photoOverride !== undefined ? photoOverride : activePhotoRef.current;
    scheduleRender(newYaml, false, photoToRender);
  };

  const handleUploadPhoto = async (file: File) => {
    if (!ACCEPTED_PHOTO_TYPES.includes(file.type as (typeof ACCEPTED_PHOTO_TYPES)[number])) {
      toast.error("Unsupported image type", {
        description: "Please upload a PNG, JPEG, or WebP image.",
      });
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error("Image too large", {
        description: "Please choose an image smaller than 5 MB.",
      });
      return;
    }

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const filename = sanitizePhotoFilename(file.name, file.type);
      const stored: StoredPhoto = { filename, mimeType: file.type, bytes };
      await saveResumePhoto(activeResumeId, stored);

      if (photoPreviewUrlRef.current) {
        URL.revokeObjectURL(photoPreviewUrlRef.current);
      }
      const previewUrl = URL.createObjectURL(new Blob([bytes.slice()], { type: file.type }));
      photoPreviewUrlRef.current = previewUrl;
      activePhotoRef.current = stored;
      setActivePhoto({ resumeId: activeResumeId, photo: stored, previewUrl });

      if (formModel) {
        const updatedModel: RenderCVFormModel = {
          ...formModel,
          cv: { ...formModel.cv, photo: filename },
        };
        setHistory({
          resumeId: activeResumeId,
          past: [...currentHistory.past.slice(-49), formModel],
          future: [],
        });
        applyModelUpdate(updatedModel, stored);
      }
      toast.success(`Uploaded "${filename}"`);
    } catch (err) {
      toast.error("Photo upload failed", {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const handleRemovePhoto = () => {
    void deleteResumePhoto(activeResumeId).catch(() => {});
    if (photoPreviewUrlRef.current) {
      URL.revokeObjectURL(photoPreviewUrlRef.current);
      photoPreviewUrlRef.current = null;
    }
    activePhotoRef.current = null;
    setActivePhoto({ resumeId: activeResumeId, photo: null, previewUrl: null });

    if (formModel) {
      const updatedModel: RenderCVFormModel = {
        ...formModel,
        cv: { ...formModel.cv, photo: undefined },
      };
      setHistory({
        resumeId: activeResumeId,
        past: [...currentHistory.past.slice(-49), formModel],
        future: [],
      });
      applyModelUpdate(updatedModel, null);
    }
    toast.success("Removed photo");
  };

  const handleDeleteResume = (id: string) => {
    void deleteResumePhoto(id).catch(() => {});
    deleteResume(id);
  };

  const handleFormChange = (updatedModel: RenderCVFormModel) => {
    if (formModel) {
      setHistory({
        resumeId: activeResumeId,
        past: [...currentHistory.past.slice(-49), formModel],
        future: [],
      });
    }
    applyModelUpdate(updatedModel);
  };

  const handleUndo = () => {
    if (!formModel || currentHistory.past.length === 0) return;
    const previous = currentHistory.past[currentHistory.past.length - 1];
    setHistory({
      resumeId: activeResumeId,
      past: currentHistory.past.slice(0, -1),
      future: [formModel, ...currentHistory.future.slice(0, 49)],
    });
    applyModelUpdate(previous);
  };

  const handleRedo = () => {
    if (!formModel || currentHistory.future.length === 0) return;
    const next = currentHistory.future[0];
    setHistory({
      resumeId: activeResumeId,
      past: [...currentHistory.past.slice(-49), formModel],
      future: currentHistory.future.slice(1),
    });
    applyModelUpdate(next);
  };

  // Mod+K works anywhere (including inside inputs and Monaco) to toggle Command Palette
  useHotkey("Mod+K", () => setCommandOpen((prev) => !prev), {
    ignoreInputs: false,
    preventDefault: true,
  });

  useHotkey("Mod+\\", toggleSidebar, {
    ignoreInputs: false,
    preventDefault: true,
  });

  useHotkeys(
    [
      {
        hotkey: "Mod+Z",
        callback: handleUndo,
        options: { enabled: currentHistory.past.length > 0, preventDefault: true },
      },
      {
        hotkey: "Mod+Shift+Z",
        callback: handleRedo,
        options: { enabled: currentHistory.future.length > 0, preventDefault: true },
      },
      {
        hotkey: "Mod+Y",
        callback: handleRedo,
        options: { enabled: currentHistory.future.length > 0, preventDefault: true },
      },
      {
        hotkey: "Mod+Shift+Y",
        callback: () => setViewMode((prev) => (prev === "yaml" ? "form" : "yaml")),
        options: { preventDefault: true },
      },
      {
        hotkey: "Mod+=",
        callback: zoomIn,
        options: { preventDefault: true },
      },
      {
        hotkey: "Mod+-",
        callback: zoomOut,
        options: { preventDefault: true },
      },
      {
        hotkey: "Mod+0",
        callback: resetZoom,
        options: { preventDefault: true },
      },
    ],
    {
      ignoreInputs: true,
    },
  );

  const handleSelectSection = (sectionKey: string) => {
    setActiveTab("CV");
    setViewMode("form");
    if (isMobile) setMobileTab("editor");
    window.setTimeout(() => {
      const target = document.querySelector<HTMLElement>(
        `[data-section-key="${CSS.escape(sectionKey)}"]`,
      );
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleSelectCvTheme = (theme: string) => {
    if (!formModel) return;
    handleFormChange({
      ...formModel,
      design: {
        ...formModel.design,
        theme,
      },
    });
    toast.success(`Theme set to "${theme}"`);
  };

  const handleDownloadPdf = () => {
    if (!pdfUrl) return;
    const filename = slugifyFilename(activeResume?.title, "pdf", "resume.pdf");
    downloadUrl(pdfUrl, filename);
    toast.success(`Exported ${filename}`);
  };

  useHotkey(
    "Mod+S",
    () => {
      if (pdfUrl) handleDownloadPdf();
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      enabled: Boolean(pdfUrl),
    },
  );

  const handleDownloadYaml = () => {
    if (!activeResume) return;
    const filename = slugifyFilename(activeResume.title, "yaml", "resume.yaml");
    downloadText(activeResume.yaml, filename, "application/x-yaml;charset=utf-8");
    toast.success(`Exported ${filename}`);
  };

  const handleDownloadTypst = () => {
    if (!typstSource) return;
    const filename = slugifyFilename(activeResume?.title, "typ", "resume.typ");
    downloadText(typstSource, filename, "text/plain;charset=utf-8");
    toast.success(`Exported ${filename}`);
  };

  const handleDownloadHtml = () => {
    if (!htmlSource) return;
    const filename = slugifyFilename(activeResume?.title, "html", "resume.html");
    downloadText(htmlSource, filename, "text/html;charset=utf-8");
    toast.success(`Exported ${filename}`);
  };

  const handleDownloadMarkdown = () => {
    if (!markdownSource) return;
    const filename = slugifyFilename(activeResume?.title, "md", "resume.md");
    downloadText(markdownSource, filename, "text/markdown;charset=utf-8");
    toast.success(`Exported ${filename}`);
  };

  const handleDownloadPng = async () => {
    if (!pdfUrl || exportingPng) return;
    setExportingPng(true);
    try {
      await exportPdfAsPng(pdfUrl, activeResume?.title);
      toast.success("Exported PNG images");
    } catch (err) {
      toast.error("PNG export failed", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setExportingPng(false);
    }
  };

  const handleDownloadAll = () => {
    const encoder = new TextEncoder();
    const usedNames = new Set<string>();
    const entries = resumes.map((resume) => {
      const baseFilename = slugifyFilename(resume.title, "yaml", "resume.yaml");
      let filename = baseFilename;
      if (usedNames.has(filename)) {
        const stem = baseFilename.replace(/\.yaml$/, "");
        let suffix = 2;
        while (usedNames.has(`${stem}_${suffix}.yaml`)) {
          suffix += 1;
        }
        filename = `${stem}_${suffix}.yaml`;
      }
      usedNames.add(filename);
      return { name: filename, data: encoder.encode(resume.yaml) };
    });
    downloadBlob(createZipBlob(entries), "rendercv_resumes.zip");
    toast.success(`Exported ${entries.length} resume${entries.length === 1 ? "" : "s"} as ZIP`);
  };

  const sidebarToggleLabel = isMobile
    ? mobileSidebarOpen
      ? "Close Sidebar"
      : "Open Sidebar"
    : sidebarCollapsed
      ? "Open Sidebar"
      : "Close Sidebar";

  const currentPhoto = activePhoto.resumeId === activeResumeId ? activePhoto.photo : null;
  const currentPhotoPreviewUrl =
    activePhoto.resumeId === activeResumeId ? activePhoto.previewUrl : null;

  const editorPane = (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      {formModel ? (
        <VisualEditor
          key={activeResumeId}
          model={formModel}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          viewMode={viewMode}
          effectiveTheme={effectiveTheme}
          photo={currentPhoto}
          photoPreviewUrl={currentPhotoPreviewUrl}
          onUploadPhoto={(file) => void handleUploadPhoto(file)}
          onRemovePhoto={handleRemovePhoto}
          onChange={handleFormChange}
          onTabYamlError={setSyncWarning}
        />
      ) : (
        <div className="flex flex-1 items-center justify-center gap-2 p-5 text-sm text-muted-foreground">
          <Spinner />
          <span>Loading editor...</span>
        </div>
      )}
    </div>
  );

  const previewPane = (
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
          <PdfPreview
            pdfUrl={pdfUrl}
            zoom={zoom}
            fitWidth={fitWidth}
            onReleaseUrl={releasePdfUrl}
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
          <ButtonGroup className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 touch-manipulation rounded-full border border-border bg-card/90 p-1 shadow-lg backdrop-blur sm:hidden [&>[data-slot]]:rounded-full!">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Zoom out"
              onClick={zoomOut}
              className="size-10 rounded-full"
            >
              <Minus className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Fit width"
              onClick={resetZoom}
              className="h-10 min-w-16 rounded-full px-3 text-xs font-semibold tabular-nums"
            >
              {fitWidth ? "Fit" : `${zoom}%`}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Zoom in"
              onClick={zoomIn}
              className="size-10 rounded-full"
            >
              <Plus className="size-4" />
            </Button>
          </ButtonGroup>
        )}
      </div>
    </div>
  );

  return (
    <TooltipProvider>
      <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
        {/* Desktop Left Sidebar */}
        {!isMobile && (
          <Sidebar
            collapsed={sidebarCollapsed}
            resumes={resumes}
            activeId={activeResumeId}
            onSelect={handleSelectResume}
            onCreateNew={createResume}
            onImportYaml={handleImportResume}
            onRename={renameResume}
            onDuplicate={duplicateResume}
            onDelete={handleDeleteResume}
            onDownloadAll={handleDownloadAll}
          />
        )}

        {/* Mobile Slide-Over Sidebar */}
        {isMobile && (
          <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
            <SheetContent
              side="left"
              showCloseButton={false}
              className="h-dvh w-[270px] max-w-[85vw] gap-0 border-r border-sidebar-border bg-sidebar p-0"
            >
              <SheetTitle className="sr-only">Resumes</SheetTitle>
              <Sidebar
                collapsed={false}
                resumes={resumes}
                activeId={activeResumeId}
                onSelect={handleSelectResume}
                onCreateNew={handleCreateResume}
                onImportYaml={handleImportResume}
                onRename={renameResume}
                onDuplicate={duplicateResume}
                onDelete={handleDeleteResume}
                onDownloadAll={handleDownloadAll}
              />
            </SheetContent>
          </Sheet>
        )}

        {/* Center + Right Pane */}
        <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
          {/* Top Navbar */}
          <header className="flex h-12 shrink-0 items-center justify-between gap-1 border-b border-border bg-[var(--bg-header)] px-2 sm:gap-2 sm:px-4">
            {/* Left tools: Sidebar Toggle + Undo / Redo */}
            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={sidebarToggleLabel}
                      onClick={toggleSidebar}
                      className="size-9 text-muted-foreground hover:text-foreground sm:size-7"
                    />
                  }
                >
                  <PanelLeft className="size-4" />
                </TooltipTrigger>
                <TooltipContent side="bottom" className="gap-2">
                  <span>{sidebarToggleLabel}</span>
                  <Kbd>{formatForDisplay("Mod+\\")}</Kbd>
                </TooltipContent>
              </Tooltip>

              <Separator orientation="vertical" className="mx-0.5 h-4 sm:mx-1" />

              <ButtonGroup aria-label="History">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Undo"
                        onClick={handleUndo}
                        disabled={currentHistory.past.length === 0}
                        className="size-9 text-muted-foreground hover:text-foreground sm:size-7"
                      />
                    }
                  >
                    <Undo2 className="size-4" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="gap-2">
                    <span>Undo</span>
                    <Kbd>{formatForDisplay("Mod+Z")}</Kbd>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Redo"
                        onClick={handleRedo}
                        disabled={currentHistory.future.length === 0}
                        className="size-9 text-muted-foreground hover:text-foreground sm:size-7"
                      />
                    }
                  >
                    <Redo2 className="size-4" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="gap-2">
                    <span>Redo</span>
                    <Kbd>{formatForDisplay("Mod+Shift+Z")}</Kbd>
                  </TooltipContent>
                </Tooltip>
              </ButtonGroup>
            </div>

            {/* Right tools: Command Palette, YAML toggle, Zoom, Exports, Theme Toggle */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="outline"
                      size="xs"
                      aria-label="Open command palette"
                      onClick={() => setCommandOpen(true)}
                      className="hidden h-7 gap-1.5 bg-secondary/40 px-2 text-xs font-normal text-muted-foreground hover:text-foreground md:inline-flex"
                    />
                  }
                >
                  <Search className="size-3.5" />
                  <span>Search</span>
                  <Kbd className="ml-1 h-4 px-1 text-[10px]">{formatForDisplay("Mod+K")}</Kbd>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="gap-2">
                  <span>Command palette</span>
                  <Kbd>{formatForDisplay("Mod+K")}</Kbd>
                </TooltipContent>
              </Tooltip>

              {/* Form / YAML Toggle */}
              <label
                htmlFor="yaml-view-toggle"
                className="flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-muted-foreground select-none hover:text-foreground sm:gap-2"
              >
                <Switch
                  id="yaml-view-toggle"
                  checked={viewMode === "yaml"}
                  onCheckedChange={(checked) => setViewMode(checked ? "yaml" : "form")}
                />
                <span>YAML</span>
              </label>

              <Separator orientation="vertical" className="hidden h-4 sm:block" />

              {/* Zoom Controls */}
              <ButtonGroup aria-label="Zoom controls" className="hidden sm:flex">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="outline"
                        size="icon-xs"
                        aria-label="Zoom Out"
                        onClick={zoomOut}
                        className="text-muted-foreground hover:text-foreground"
                      />
                    }
                  >
                    <Minus className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="gap-2">
                    <span>Zoom out</span>
                    <Kbd>{formatForDisplay("Mod+-")}</Kbd>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="outline"
                        size="xs"
                        aria-label="Fit width"
                        onClick={resetZoom}
                        className="min-w-11 px-1.5 text-center text-xs font-semibold tabular-nums"
                      />
                    }
                  >
                    {fitWidth ? "Fit" : `${zoom}%`}
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="gap-2">
                    <span>Fit width</span>
                    <Kbd>{formatForDisplay("Mod+0")}</Kbd>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="outline"
                        size="icon-xs"
                        aria-label="Zoom In"
                        onClick={zoomIn}
                        className="text-muted-foreground hover:text-foreground"
                      />
                    }
                  >
                    <Plus className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="gap-2">
                    <span>Zoom in</span>
                    <Kbd>{formatForDisplay("Mod+=")}</Kbd>
                  </TooltipContent>
                </Tooltip>
              </ButtonGroup>

              <Separator orientation="vertical" className="hidden h-4 sm:block" />

              {/* Export Controls: Split PDF download + Export menu */}
              <div className="flex items-center gap-1 sm:gap-1.5">
                <ButtonGroup aria-label="Export">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          variant="outline"
                          size="icon-sm"
                          aria-label="Download PDF"
                          onClick={handleDownloadPdf}
                          disabled={!pdfUrl}
                          className="size-9 bg-secondary/60 sm:h-7 sm:w-auto sm:gap-1 sm:px-2.5 sm:text-xs sm:font-semibold"
                        />
                      }
                    >
                      <Download className="size-4 sm:size-3.5" />
                      <span className="hidden sm:inline">PDF</span>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="gap-2">
                      <span>Download PDF</span>
                      <Kbd>{formatForDisplay("Mod+S")}</Kbd>
                    </TooltipContent>
                  </Tooltip>

                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="outline"
                          size="icon-sm"
                          aria-label="More export options"
                          className="hidden size-7 bg-secondary/60 sm:inline-flex"
                        />
                      }
                    >
                      <ChevronDown className="size-3.5" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-auto min-w-44">
                      <DropdownMenuItem onClick={handleDownloadPdf} disabled={!pdfUrl}>
                        <FileText className="size-3.5" />
                        Download PDF
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleDownloadYaml} disabled={!activeResume}>
                        <FileCode className="size-3.5" />
                        Download YAML
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleDownloadTypst} disabled={!typstSource}>
                        <FileType className="size-3.5" />
                        Download Typst (.typ)
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleDownloadHtml} disabled={!htmlSource}>
                        <Code2 className="size-3.5" />
                        Download HTML (.html)
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleDownloadMarkdown} disabled={!markdownSource}>
                        <FileCode2 className="size-3.5" />
                        Download Markdown (.md)
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => void handleDownloadPng()}
                        disabled={!pdfUrl || exportingPng}
                      >
                        <Image className="size-3.5" />
                        {exportingPng ? "Exporting PNG..." : "Download PNG"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="outline"
                          size="icon-sm"
                          aria-label="More exports"
                          className="size-9 bg-secondary/60 sm:hidden"
                        />
                      }
                    >
                      <MoreVertical className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-auto min-w-44">
                      <DropdownMenuItem onClick={handleDownloadYaml} disabled={!activeResume}>
                        <FileCode className="size-3.5" />
                        Download YAML
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleDownloadTypst} disabled={!typstSource}>
                        <FileType className="size-3.5" />
                        Download Typst (.typ)
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleDownloadHtml} disabled={!htmlSource}>
                        <Code2 className="size-3.5" />
                        Download HTML (.html)
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleDownloadMarkdown} disabled={!markdownSource}>
                        <FileCode2 className="size-3.5" />
                        Download Markdown (.md)
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => void handleDownloadPng()}
                        disabled={!pdfUrl || exportingPng}
                      >
                        <Image className="size-3.5" />
                        {exportingPng ? "Exporting PNG..." : "Download PNG"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </ButtonGroup>

                <DropdownMenu>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="outline"
                              size="icon-sm"
                              aria-label={`Theme: ${themeMode}`}
                              className="size-9 bg-secondary/60 sm:size-7"
                            />
                          }
                        />
                      }
                    >
                      {themeMode === "system" ? (
                        <Monitor className="size-4" />
                      ) : themeMode === "dark" ? (
                        <Moon className="size-4" />
                      ) : (
                        <Sun className="size-4" />
                      )}
                    </TooltipTrigger>
                    <TooltipContent side="bottom">Theme: {themeMode}</TooltipContent>
                  </Tooltip>
                  <DropdownMenuContent align="end" className="w-auto min-w-36">
                    <DropdownMenuRadioGroup
                      value={themeMode}
                      onValueChange={(value) => {
                        if (value === "system" || value === "light" || value === "dark") {
                          setThemeMode(value);
                        }
                      }}
                    >
                      <DropdownMenuRadioItem value="system">
                        <Monitor className="size-3.5" />
                        System
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="light">
                        <Sun className="size-3.5" />
                        Light
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="dark">
                        <Moon className="size-3.5" />
                        Dark
                      </DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </header>

          {/* Sync Warning Banner */}
          {syncWarning && (
            <Alert className="rounded-none border-x-0 border-t-0 border-amber-200 bg-amber-50 px-4 py-1.5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/50 dark:text-amber-200">
              <AlertCircle className="size-3.5" />
              <AlertDescription className="text-xs text-current">
                {syncWarning} (Visual form preserves last valid state)
              </AlertDescription>
            </Alert>
          )}

          {/* Main Workspace: Mobile Tabs or Desktop Resizable Split */}
          {isMobile ? (
            <Tabs
              value={mobileTab}
              onValueChange={(value) => {
                if (value === "editor" || value === "preview") {
                  setMobileTab(value);
                }
              }}
              className="min-h-0 flex-1 gap-0"
            >
              <div className="shrink-0 border-b border-border bg-[var(--bg-header)] px-3 py-1.5">
                <TabsList className="w-full">
                  <TabsTrigger value="editor">
                    <FileEdit className="size-3.5" />
                    Editor
                  </TabsTrigger>
                  <TabsTrigger value="preview">
                    <Eye className="size-3.5" />
                    Preview
                  </TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="editor" className="min-h-0 overflow-hidden">
                {editorPane}
              </TabsContent>
              <TabsContent value="preview" className="min-h-0 overflow-hidden">
                {previewPane}
              </TabsContent>
            </Tabs>
          ) : (
            <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
              <ResizablePanel defaultSize="50%" minSize="25%">
                {editorPane}
              </ResizablePanel>
              <ResizableHandle withHandle className="w-1.5 bg-border hover:bg-primary/60" />
              <ResizablePanel defaultSize="50%" minSize="25%">
                {previewPane}
              </ResizablePanel>
            </ResizablePanelGroup>
          )}
        </div>
      </div>
      {commandOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            open={commandOpen}
            onOpenChange={setCommandOpen}
            resumes={resumes}
            activeResumeId={activeResumeId}
            sectionKeys={Object.keys(formModel?.cv.sections ?? {})}
            currentCvTheme={
              typeof formModel?.design?.theme === "string" ? formModel.design.theme : "classic"
            }
            themeMode={themeMode}
            viewMode={viewMode}
            canUndo={currentHistory.past.length > 0}
            canRedo={currentHistory.future.length > 0}
            canExportPdf={Boolean(pdfUrl)}
            canExportTypst={Boolean(typstSource)}
            canExportHtml={Boolean(htmlSource)}
            canExportMarkdown={Boolean(markdownSource)}
            onSelectTab={(tab) => {
              setActiveTab(tab);
              if (isMobile) setMobileTab("editor");
            }}
            onSelectSection={handleSelectSection}
            onSelectCvTheme={handleSelectCvTheme}
            onSelectResume={handleSelectResume}
            onCreateResume={handleCreateResume}
            onToggleViewMode={() => setViewMode((prev) => (prev === "yaml" ? "form" : "yaml"))}
            onToggleSidebar={toggleSidebar}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onZoomIn={zoomIn}
            onZoomOut={zoomOut}
            onResetZoom={resetZoom}
            onSetThemeMode={setThemeMode}
            onExportPdf={handleDownloadPdf}
            onExportYaml={handleDownloadYaml}
            onExportTypst={handleDownloadTypst}
            onExportHtml={handleDownloadHtml}
            onExportMarkdown={handleDownloadMarkdown}
            onExportPng={() => void handleDownloadPng()}
            onExportAll={handleDownloadAll}
          />
        </Suspense>
      )}
      <Toaster theme={themeMode} position="bottom-right" />
    </TooltipProvider>
  );
}
