import { Suspense, lazy, useCallback, useMemo, useState } from "react";
import { AlertCircle, Eye, FileEdit } from "lucide-react";
import { toast } from "sonner";
import { Sidebar } from "@/features/resumes/components/Sidebar";
import { VisualEditor } from "@/features/editor/components/VisualEditor";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-mobile";
import { useCvRenderer } from "@/features/preview/hooks/useCvRenderer";
import { useResumePhoto } from "@/features/resumes/hooks/useResumePhoto";
import { useResumes } from "@/features/resumes/hooks/useResumes";
import { useTheme } from "@/hooks/useTheme";
import { useZoom } from "@/hooks/useZoom";
import type { StoredPhoto } from "@/features/resumes/storage/photoStorage";
import {
  mergeSplitYaml,
  modelToYaml,
  yamlToModel,
  type EditorTab,
  type RenderCVFormModel,
} from "@/features/editor/utils/yamlAdapter";
import { AppHeader } from "./AppHeader";
import {
  exportAllResumesZip,
  exportHtml,
  exportMarkdown,
  exportPdf,
  exportPng,
  exportTypst,
  exportYaml,
} from "@/features/export/exportResume";
import { PreviewPane } from "./PreviewPane";
import { useAppHotkeys } from "./useAppHotkeys";
import { useHistory } from "@/features/editor/hooks/useHistory";

const CommandPalette = lazy(() =>
  import("@/app/CommandPalette").then((m) => ({ default: m.CommandPalette })),
);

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
    if (isMobile) setMobileSidebarOpen(false);
  };

  const handleCreateResume = () => {
    createResume();
    if (isMobile) setMobileSidebarOpen(false);
  };

  const handlePhotoLoaded = useCallback(
    (yaml: string, loaded: StoredPhoto | null) => {
      scheduleRender(yaml, true, loaded);
    },
    [scheduleRender],
  );

  const {
    photo: currentPhoto,
    previewUrl: currentPhotoPreviewUrl,
    photoRef: activePhotoRef,
    uploadPhoto,
    removePhoto,
    deletePhotoForResume,
  } = useResumePhoto(activeResumeId, activeResume?.yaml, handlePhotoLoaded);

  const { canUndo, canRedo, pushHistory, undo, redo } = useHistory(activeResumeId);

  const applyModelUpdate = (
    updatedModel: RenderCVFormModel,
    photoOverride?: StoredPhoto | null,
  ) => {
    setSyncWarning(null);
    const newYaml = modelToYaml(updatedModel);
    updateActiveYaml(newYaml);
    const photoToRender = photoOverride !== undefined ? photoOverride : activePhotoRef.current;
    scheduleRender(newYaml, false, photoToRender);
  };

  const handleFormChange = (updatedModel: RenderCVFormModel) => {
    if (formModel) pushHistory(formModel);
    applyModelUpdate(updatedModel);
  };

  const handleImportResume = (title: string, yaml: string) => {
    if (formModel) {
      const result = mergeSplitYaml(formModel, yaml);
      if (result.kind === "split") {
        handleFormChange(result.model);
        toast.success(`Merged "${title}.yaml" into current resume`);
        if (isMobile) setMobileSidebarOpen(false);
        return;
      }
      if (result.kind === "error") {
        setSyncWarning(result.error);
        toast.error(`Failed to import "${title}.yaml"`, { description: result.error });
        if (isMobile) setMobileSidebarOpen(false);
        return;
      }
    }
    importResume(title, yaml);
    toast.success(`Imported "${title}"`);
    if (isMobile) setMobileSidebarOpen(false);
  };

  const handleUploadPhoto = (file: File) => {
    void uploadPhoto(file, (filename, stored) => {
      if (!formModel) return;
      pushHistory(formModel);
      applyModelUpdate({ ...formModel, cv: { ...formModel.cv, photo: filename } }, stored);
    });
  };

  const handleRemovePhoto = () => {
    removePhoto(() => {
      if (!formModel) return;
      pushHistory(formModel);
      applyModelUpdate({ ...formModel, cv: { ...formModel.cv, photo: undefined } }, null);
    });
  };

  const handleDeleteResume = (id: string) => {
    deletePhotoForResume(id);
    deleteResume(id);
  };

  const handleUndo = () => {
    const previous = undo(formModel);
    if (previous) applyModelUpdate(previous);
  };

  const handleRedo = () => {
    const next = redo(formModel);
    if (next) applyModelUpdate(next);
  };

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
      design: { ...formModel.design, theme },
    });
    toast.success(`Theme set to "${theme}"`);
  };

  const handleDownloadPdf = () => exportPdf(pdfUrl, activeResume?.title);
  const handleDownloadYaml = () => exportYaml(activeResume);
  const handleDownloadTypst = () => exportTypst(typstSource, activeResume?.title);
  const handleDownloadHtml = () => exportHtml(htmlSource, activeResume?.title);
  const handleDownloadMarkdown = () => exportMarkdown(markdownSource, activeResume?.title);
  const handleDownloadAll = () => exportAllResumesZip(resumes);

  const handleDownloadPng = async () => {
    if (!pdfUrl || exportingPng) return;
    setExportingPng(true);
    try {
      await exportPng(pdfUrl, activeResume?.title);
    } finally {
      setExportingPng(false);
    }
  };

  const toggleViewMode = () => setViewMode((prev) => (prev === "yaml" ? "form" : "yaml"));

  useAppHotkeys({
    canUndo,
    canRedo,
    canExportPdf: Boolean(pdfUrl),
    onToggleCommandPalette: () => setCommandOpen((prev) => !prev),
    onToggleSidebar: toggleSidebar,
    onUndo: handleUndo,
    onRedo: handleRedo,
    onToggleViewMode: toggleViewMode,
    onZoomIn: zoomIn,
    onZoomOut: zoomOut,
    onResetZoom: resetZoom,
    onExportPdf: handleDownloadPdf,
  });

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
          photo={currentPhoto}
          photoPreviewUrl={currentPhotoPreviewUrl}
          onUploadPhoto={(file) => handleUploadPhoto(file)}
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
    <PreviewPane
      previewScrollRef={previewScrollRef}
      pdfUrl={pdfUrl}
      zoom={zoom}
      fitWidth={fitWidth}
      loading={loading}
      error={error}
      lastRendered={lastRendered}
      progress={progress}
      onReleaseUrl={releasePdfUrl}
      onZoomIn={zoomIn}
      onZoomOut={zoomOut}
      onResetZoom={resetZoom}
    />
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
          <AppHeader
            sidebarToggleLabel={sidebarToggleLabel}
            onToggleSidebar={toggleSidebar}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onOpenCommandPalette={() => setCommandOpen(true)}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            zoom={zoom}
            fitWidth={fitWidth}
            onZoomIn={zoomIn}
            onZoomOut={zoomOut}
            onResetZoom={resetZoom}
            themeMode={themeMode}
            onSetThemeMode={setThemeMode}
            canExportPdf={Boolean(pdfUrl)}
            canExportYaml={Boolean(activeResume)}
            canExportTypst={Boolean(typstSource)}
            canExportHtml={Boolean(htmlSource)}
            canExportMarkdown={Boolean(markdownSource)}
            exportingPng={exportingPng}
            onExportPdf={handleDownloadPdf}
            onExportYaml={handleDownloadYaml}
            onExportTypst={handleDownloadTypst}
            onExportHtml={handleDownloadHtml}
            onExportMarkdown={handleDownloadMarkdown}
            onExportPng={() => void handleDownloadPng()}
          />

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
            canUndo={canUndo}
            canRedo={canRedo}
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
            onToggleViewMode={toggleViewMode}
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
