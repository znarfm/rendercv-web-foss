import { useState, useEffect } from "react";
import {
  Download,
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
} from "lucide-react";
import { Sidebar } from "./components/Sidebar";
import { VisualEditor } from "./components/VisualEditor";
import { PdfPreview } from "./components/PdfPreview";
import {
  yamlToModel,
  modelToYaml,
  type RenderCVFormModel,
  type EditorTab,
} from "./utils/yamlAdapter";
import { slugifyFilename, downloadText, downloadUrl } from "./utils/download";
import { useTheme } from "./hooks/useTheme";
import { useZoom } from "./hooks/useZoom";
import { useResumes } from "./hooks/useResumes";
import { useCvRenderer } from "./hooks/useCvRenderer";
import { useIsMobile } from "./hooks/use-mobile";
import { Button } from "@/components/ui/button";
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
  const [activeTab, setActiveTab] = useState<EditorTab>("CV");
  const [viewMode, setViewMode] = useState<"form" | "yaml">("form");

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
    loading,
    error,
    lastRendered,
    progress,
    scheduleRender,
    releasePdfUrl,
  } = useCvRenderer();

  const [formState, setFormState] = useState<{
    resumeId: string | null;
    model: RenderCVFormModel | null;
    warning: string | null;
  }>(() => {
    if (!activeResume) return { resumeId: null, model: null, warning: null };
    const { model, error: parseError } = yamlToModel(activeResume.yaml);
    return { resumeId: activeResumeId, model, warning: parseError ?? null };
  });

  // Sync parsed form state when switching active resume without calling setState in an effect
  let formModel = formState.model;
  let syncWarning = formState.warning;
  if (activeResume && formState.resumeId !== activeResumeId) {
    const { model, error: parseError } = yamlToModel(activeResume.yaml);
    formModel = parseError ? formState.model : model;
    syncWarning = parseError ?? null;
    setFormState({ resumeId: activeResumeId, model: formModel, warning: syncWarning });
  }

  const setSyncWarning = (warning: string | null) => {
    setFormState((prev) => (prev.warning === warning ? prev : { ...prev, warning }));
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
    importResume(title, yaml);
    if (isMobile) {
      setMobileSidebarOpen(false);
    }
  };

  // Trigger immediate render when switching active resume (including initial load)
  useEffect(() => {
    if (!activeResume) return;
    scheduleRender(activeResume.yaml, true);
    // Intentionally keyed on activeResumeId so in-place form edits don't skip debounce
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeResumeId, scheduleRender]);

  const [history, setHistory] = useState<{
    resumeId: string;
    past: RenderCVFormModel[];
    future: RenderCVFormModel[];
  }>({ resumeId: activeResumeId, past: [], future: [] });

  const currentHistory =
    history.resumeId === activeResumeId
      ? history
      : { resumeId: activeResumeId, past: [], future: [] };

  const applyModelUpdate = (updatedModel: RenderCVFormModel) => {
    setFormState({ resumeId: activeResumeId, model: updatedModel, warning: null });
    const newYaml = modelToYaml(updatedModel);
    updateActiveYaml(newYaml);
    scheduleRender(newYaml);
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

  const handleDownloadPdf = () => {
    if (!pdfUrl) return;
    const filename = slugifyFilename(activeResume?.title, "pdf", "resume.pdf");
    downloadUrl(pdfUrl, filename);
  };

  const handleDownloadYaml = () => {
    if (!activeResume) return;
    const filename = slugifyFilename(activeResume.title, "yaml", "resume.yaml");
    downloadText(activeResume.yaml, filename, "application/x-yaml;charset=utf-8");
  };

  const handleDownloadTypst = () => {
    if (!typstSource) return;
    const filename = slugifyFilename(activeResume?.title, "typ", "resume.typ");
    downloadText(typstSource, filename, "text/plain;charset=utf-8");
  };

  const handleDownloadAll = () => {
    downloadText(
      JSON.stringify(resumes, null, 2),
      "rendercv_resumes.json",
      "application/json;charset=utf-8",
    );
  };

  const sidebarToggleLabel = isMobile
    ? mobileSidebarOpen
      ? "Close Sidebar"
      : "Open Sidebar"
    : sidebarCollapsed
      ? "Open Sidebar"
      : "Close Sidebar";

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
          <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 touch-manipulation items-center gap-0.5 rounded-full border border-border bg-card/90 p-1 shadow-lg backdrop-blur sm:hidden">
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
          </div>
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
            onImportYaml={importResume}
            onRename={renameResume}
            onDuplicate={duplicateResume}
            onDelete={deleteResume}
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
                onDelete={deleteResume}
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
                <TooltipContent side="bottom">{sidebarToggleLabel}</TooltipContent>
              </Tooltip>

              <Separator orientation="vertical" className="mx-0.5 h-4 sm:mx-1" />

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
                <TooltipContent side="bottom">Undo</TooltipContent>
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
                <TooltipContent side="bottom">Redo</TooltipContent>
              </Tooltip>
            </div>

            {/* Right tools: YAML toggle, Zoom, Exports, Theme Toggle */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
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
              <div className="hidden items-center gap-0.5 sm:flex">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Zoom Out"
                        onClick={zoomOut}
                        className="text-muted-foreground hover:text-foreground"
                      />
                    }
                  >
                    <Minus className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Zoom out</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="xs"
                        aria-label="Fit width"
                        onClick={resetZoom}
                        className="min-w-11 px-1.5 text-center text-xs font-semibold tabular-nums"
                      />
                    }
                  >
                    {fitWidth ? "Fit" : `${zoom}%`}
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Fit width (reset zoom)</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Zoom In"
                        onClick={zoomIn}
                        className="text-muted-foreground hover:text-foreground"
                      />
                    }
                  >
                    <Plus className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Zoom in</TooltipContent>
                </Tooltip>
              </div>

              <Separator orientation="vertical" className="hidden h-4 sm:block" />

              {/* Export Buttons: YAML, TYP, PDF */}
              <div className="flex items-center gap-1 sm:gap-1.5">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={handleDownloadYaml}
                        disabled={!activeResume}
                        className="hidden text-[11px] font-semibold sm:inline-flex"
                      />
                    }
                  >
                    YAML
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Download YAML</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={handleDownloadTypst}
                        disabled={!typstSource}
                        className="hidden text-[11px] font-semibold sm:inline-flex"
                      />
                    }
                  >
                    TYP
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Download Typst (.typ)</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="outline"
                        size="icon-sm"
                        aria-label="Download PDF"
                        onClick={handleDownloadPdf}
                        disabled={!pdfUrl}
                        className="size-9 bg-secondary/60 sm:size-7"
                      />
                    }
                  >
                    <Download className="size-4" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Download PDF</TooltipContent>
                </Tooltip>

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
                  <DropdownMenuContent align="end" className="w-auto min-w-40">
                    <DropdownMenuItem onClick={handleDownloadYaml} disabled={!activeResume}>
                      <Download className="size-3.5" />
                      Download YAML
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleDownloadTypst} disabled={!typstSource}>
                      <Download className="size-3.5" />
                      Download Typst (.typ)
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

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
    </TooltipProvider>
  );
}
