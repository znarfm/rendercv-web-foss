import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Eye, FileCode2, FileEdit, RotateCcw, Upload } from "lucide-react";
import { toast } from "sonner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Sidebar } from "@/features/resumes/components/Sidebar";
import { VisualEditor } from "@/features/editor/components/VisualEditor";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { SidebarInset, SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useCvRenderer } from "@/features/preview/hooks/useCvRenderer";
import { useResumePhoto } from "@/features/resumes/hooks/useResumePhoto";
import { useResumes } from "@/features/resumes/hooks/useResumes";
import { useTheme } from "@/hooks/useTheme";
import { useZoom } from "@/hooks/useZoom";
import { saveResumePhoto, type StoredPhoto } from "@/features/resumes/storage/photoStorage";
import {
  mergeSplitYaml,
  modelToYaml,
  yamlToModel,
  type EditorTab,
  type RenderCVFormModel,
} from "@/features/editor/utils/yamlAdapter";
import { AppHeader } from "./AppHeader";
import { PreviewPane } from "./PreviewPane";
import { useAppHotkeys } from "./useAppHotkeys";
import { useHistory } from "@/features/editor/hooks/useHistory";
import { useEditorPanelState } from "@/features/editor/hooks/useEditorPanelState";
import { useFolderSync } from "@/features/mcp/useFolderSync";
import { useWebMcp } from "@/features/mcp/useWebMcp";

const CommandPalette = lazy(() =>
  import("@/app/CommandPalette").then((m) => ({ default: m.CommandPalette })),
);
const YamlEditor = lazy(() => import("@/features/editor/components/YamlEditor"));

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem("rendercv_sidebar_collapsed") !== "true";
    } catch {
      return true;
    }
  });

  const handleSidebarOpenChange = (open: boolean) => {
    setSidebarOpen(open);
    try {
      localStorage.setItem("rendercv_sidebar_collapsed", String(!open));
    } catch {
      // Ignore storage write errors in restricted browsing contexts.
    }
  };

  return (
    <TooltipProvider>
      <SidebarProvider
        open={sidebarOpen}
        onOpenChange={handleSidebarOpenChange}
        style={{ "--sidebar-width": "250px" } as React.CSSProperties}
        className="h-dvh min-h-0 w-full overflow-hidden bg-background text-foreground"
      >
        <AppShell />
      </SidebarProvider>
    </TooltipProvider>
  );
}

function AppShell() {
  const { isMobile, open: sidebarOpen, openMobile, setOpenMobile, toggleSidebar } = useSidebar();
  const [mobileTab, setMobileTab] = useState<"editor" | "preview">("editor");
  const [commandOpen, setCommandOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<EditorTab>("CV");
  const [viewMode, setViewMode] = useState<"form" | "yaml">("form");
  const [yamlRevertToken, setYamlRevertToken] = useState(0);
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
    importResumes,
    duplicateResume,
    renameResume,
    deleteResume,
    updateActiveYaml,
    updateResumeById,
    applySyncedResumes,
  } = useResumes();
  const {
    pdfUrl,
    typstSource,
    markdownSource,
    htmlSource,
    loading,
    error,
    lastRendered,
    scheduleRender,
    releasePdfUrl,
  } = useCvRenderer();

  const [lastApplied, setLastApplied] = useState<{
    resumeId: string;
    yaml: string;
    model: RenderCVFormModel;
  } | null>(null);

  const activeYaml = activeResume?.yaml;
  const parsedForm = useMemo(() => {
    if (!activeYaml) return { model: null, error: null };
    if (lastApplied && lastApplied.resumeId === activeResumeId && lastApplied.yaml === activeYaml) {
      return { model: lastApplied.model, error: null };
    }
    return yamlToModel(activeYaml);
  }, [activeResumeId, activeYaml, lastApplied]);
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

  const handleSelectResume = (id: string) => {
    selectResume(id);
    if (isMobile) setOpenMobile(false);
  };

  const handleCreateResume = () => {
    createResume();
    if (isMobile) setOpenMobile(false);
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
    copyPhotoForResume,
    reloadPhoto,
    deletePhotoForResume,
  } = useResumePhoto(activeResumeId, activeResume?.yaml, handlePhotoLoaded);

  const { canUndo, canRedo, pushHistory, undo, redo } = useHistory(activeResumeId);
  const editorPanelState = useEditorPanelState(activeResumeId);

  const applyModelUpdate = (
    updatedModel: RenderCVFormModel,
    photoOverride?: StoredPhoto | null,
  ) => {
    setSyncWarning(null);
    const newYaml = modelToYaml(updatedModel);
    setLastApplied({
      resumeId: activeResumeId,
      yaml: newYaml,
      model: updatedModel,
    });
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
        if (isMobile) setOpenMobile(false);
        return;
      }
      if (result.kind === "error") {
        setSyncWarning(result.error);
        toast.error(`Failed to import "${title}.yaml"`, { description: result.error });
        if (isMobile) setOpenMobile(false);
        return;
      }
    }
    importResume(title, yaml);
    toast.success(`Imported "${title}"`);
    if (isMobile) setOpenMobile(false);
  };

  const activeResumeIdRef = useRef(activeResumeId);
  const resumesRef = useRef(resumes);
  useEffect(() => {
    activeResumeIdRef.current = activeResumeId;
    resumesRef.current = resumes;
  }, [activeResumeId, resumes]);

  const handleImportZip = async (file: File) => {
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const { parseBackupZip } = await import("@/features/export/exportResume");
      const parsed = await parseBackupZip(bytes);
      if (parsed.length === 0) {
        toast.error("No resumes found in ZIP archive");
        return;
      }
      const createdIds = importResumes(parsed.map(({ title, yaml }) => ({ title, yaml })));
      let restoredPhotos = 0;
      const lastId = createdIds[createdIds.length - 1];
      let lastHasPhoto = false;
      await Promise.all(
        parsed.map(async (entry, idx) => {
          const targetId = createdIds[idx];
          if (!targetId || !entry.photo) return;
          try {
            await saveResumePhoto(targetId, entry.photo);
            restoredPhotos += 1;
            if (targetId === lastId) {
              lastHasPhoto = true;
            }
          } catch {
            // Non-fatal: resume YAML is already imported.
          }
        }),
      );
      if (lastHasPhoto && activeResumeIdRef.current === lastId) {
        reloadPhoto();
      }
      const photoSuffix =
        restoredPhotos > 0 ? ` and ${restoredPhotos} photo${restoredPhotos === 1 ? "" : "s"}` : "";
      toast.success(
        `Imported ${parsed.length} resume${parsed.length === 1 ? "" : "s"}${photoSuffix}`,
      );
      if (isMobile) setOpenMobile(false);
    } catch (err) {
      toast.error("Failed to import ZIP archive", {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const handleDuplicateResume = (id: string) => {
    const newId = duplicateResume(id);
    if (newId) {
      void copyPhotoForResume(id, newId);
    }
  };

  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const dragDepthRef = useRef(0);
  const handleImportResumeRef = useRef(handleImportResume);
  const handleImportZipRef = useRef(handleImportZip);
  useEffect(() => {
    handleImportResumeRef.current = handleImportResume;
    handleImportZipRef.current = handleImportZip;
  });

  useEffect(() => {
    const hasFiles = (e: DragEvent) =>
      Boolean(e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files"));

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsDraggingFile(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    };

    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsDraggingFile(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsDraggingFile(false);
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      if (/\.zip$/i.test(file.name)) {
        void handleImportZipRef.current(file);
        return;
      }
      if (/\.(ya?ml)$/i.test(file.name)) {
        const title = file.name.replace(/\.(ya?ml)$/i, "");
        void file
          .text()
          .then((content) => handleImportResumeRef.current(title, content))
          .catch((err: unknown) => {
            toast.error("Failed to read YAML file", {
              description: err instanceof Error ? err.message : String(err),
            });
          });
      }
    };

    const resetDrag = () => {
      dragDepthRef.current = 0;
      setIsDraggingFile(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") resetDrag();
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    window.addEventListener("dragend", resetDrag);
    window.addEventListener("blur", resetDrag);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
      window.removeEventListener("dragend", resetDrag);
      window.removeEventListener("blur", resetDrag);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const formModelRef = useRef(formModel);
  const pushHistoryRef = useRef(pushHistory);
  const applyModelUpdateRef = useRef(applyModelUpdate);
  useEffect(() => {
    formModelRef.current = formModel;
    pushHistoryRef.current = pushHistory;
    applyModelUpdateRef.current = applyModelUpdate;
  });

  const handleUploadPhoto = (file: File) => {
    void uploadPhoto(file, (filename, stored) => {
      const latestModel = formModelRef.current;
      if (!latestModel) return;
      pushHistoryRef.current(latestModel);
      applyModelUpdateRef.current(
        { ...latestModel, cv: { ...latestModel.cv, photo: filename } },
        stored,
      );
    });
  };

  const handleRemovePhoto = () => {
    removePhoto(() => {
      if (!formModel) return;
      applyModelUpdate({ ...formModel, cv: { ...formModel.cv, photo: undefined } }, null);
    });
  };

  const handleDeleteResume = (id: string) => {
    deletePhotoForResume(id);
    editorPanelState.deleteResumePanelState(id);
    deleteResume(id);
  };

  const folderSync = useFolderSync({
    resumes,
    onApplyResumes: (nextResumes) => {
      const currentActiveId = activeResumeIdRef.current;
      const prevActive = resumesRef.current.find((r) => r.id === currentActiveId);
      const nextActive = nextResumes.find((r) => r.id === currentActiveId);
      applySyncedResumes(nextResumes);
      if (nextActive && prevActive && nextActive.yaml !== prevActive.yaml) {
        setSyncWarning(null);
        scheduleRender(nextActive.yaml, false, activePhotoRef.current);
      }
    },
  });

  useWebMcp({
    getResumes: () => resumesRef.current,
    getActiveResumeId: () => activeResumeIdRef.current,
    selectResume: (id) => selectResume(id),
    createResume: (title, yaml) => createResume(title, yaml),
    updateResume: (id, patch) => {
      const updated = updateResumeById(id, patch);
      if (updated && id === activeResumeIdRef.current && patch.yaml !== undefined) {
        setSyncWarning(null);
        scheduleRender(updated.yaml, false, activePhotoRef.current);
      }
      return updated;
    },
    deleteResume: (id) => handleDeleteResume(id),
  });

  const handleUndo = () => {
    const previous = undo(formModel);
    if (previous) applyModelUpdate(previous);
  };

  const handleRedo = () => {
    const next = redo(formModel);
    if (next) applyModelUpdate(next);
  };

  const scrollTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const handleSelectSection = (sectionKey: string) => {
    setActiveTab("CV");
    setViewMode("form");
    if (isMobile) setMobileTab("editor");
    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = window.setTimeout(() => {
      scrollTimerRef.current = null;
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

  const runExport = (
    action: (mod: typeof import("@/features/export/exportResume")) => void | Promise<void>,
  ) => {
    void import("@/features/export/exportResume").then(action).catch((err: unknown) => {
      toast.error("Export failed", {
        description: err instanceof Error ? err.message : String(err),
      });
    });
  };

  const handleDownloadPdf = () => runExport((m) => m.exportPdf(pdfUrl, activeResume?.title));
  const handleDownloadYaml = () => runExport((m) => m.exportYaml(activeResume));
  const handleDownloadTypst = () =>
    runExport((m) => m.exportTypst(typstSource, activeResume?.title));
  const handleDownloadHtml = () => runExport((m) => m.exportHtml(htmlSource, activeResume?.title));
  const handleDownloadMarkdown = () =>
    runExport((m) => m.exportMarkdown(markdownSource, activeResume?.title));
  const handleDownloadAll = () => runExport((m) => m.exportAllResumesZip(resumes));

  const handleDownloadPng = async () => {
    if (!pdfUrl || exportingPng) return;
    setExportingPng(true);
    try {
      const { exportPng } = await import("@/features/export/exportResume");
      await exportPng(pdfUrl, activeResume?.title);
    } catch (err) {
      toast.error("PNG export failed", {
        description: err instanceof Error ? err.message : String(err),
      });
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
    ? openMobile
      ? "Close Sidebar"
      : "Open Sidebar"
    : sidebarOpen
      ? "Close Sidebar"
      : "Open Sidebar";

  const editorPane = (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      {formModel ? (
        <VisualEditor
          key={`${activeResumeId}-${yamlRevertToken}`}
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
          panelState={editorPanelState}
        />
      ) : activeResume ? (
        <ErrorBoundary compact key={activeResumeId} fallbackTitle="Failed to load YAML editor">
          <Suspense
            fallback={
              <div className="flex flex-1 items-center justify-center gap-2 p-5 text-sm text-muted-foreground">
                <Spinner />
                <span>Loading YAML editor...</span>
              </div>
            }
          >
            <YamlEditor
              value={activeResume.yaml}
              theme={effectiveTheme === "dark" ? "vs-dark" : "light"}
              path={`rendercv/${activeResumeId}/recovery.yaml`}
              onChange={(value) => {
                const nextYaml = value ?? "";
                updateActiveYaml(nextYaml);
                const { model: recovered } = yamlToModel(nextYaml);
                if (recovered) {
                  setSyncWarning(null);
                  setLastApplied({
                    resumeId: activeResumeId,
                    yaml: nextYaml,
                    model: recovered,
                  });
                  scheduleRender(nextYaml, false, activePhotoRef.current);
                }
              }}
            />
          </Suspense>
        </ErrorBoundary>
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
      onReleaseUrl={releasePdfUrl}
      onZoomIn={zoomIn}
      onZoomOut={zoomOut}
      onResetZoom={resetZoom}
      onOpenYaml={() => {
        setViewMode("yaml");
        if (isMobile) setMobileTab("editor");
      }}
    />
  );

  return (
    <>
      <Sidebar
        resumes={resumes}
        activeId={activeResumeId}
        onSelect={handleSelectResume}
        onCreateNew={handleCreateResume}
        onImportYaml={handleImportResume}
        onImportZip={(file) => void handleImportZip(file)}
        onRename={renameResume}
        onDuplicate={handleDuplicateResume}
        onDelete={handleDeleteResume}
        onDownloadAll={handleDownloadAll}
        folderSync={{
          supported: folderSync.supported,
          folderName: folderSync.folderName,
          syncing: folderSync.syncing,
          onConnect: () => void folderSync.connectFolder(),
          onSyncNow: () => void folderSync.syncNow(),
          onDisconnect: folderSync.disconnectFolder,
        }}
        onOpenCommandPalette={() => {
          setOpenMobile(false);
          setCommandOpen(true);
        }}
      />

      {/* Center + Right Pane */}
      <SidebarInset className="h-dvh min-h-0 min-w-0 overflow-hidden">
        <h1 className="sr-only">RenderCV Web</h1>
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
          <Alert className="rounded-none border-x-0 border-t-0 border-warning-border bg-warning-bg px-4 py-1.5 text-warning motion-safe:animate-in motion-safe:duration-150 motion-safe:ease-out motion-safe:fade-in-0 motion-safe:slide-in-from-top-1 motion-reduce:animate-in motion-reduce:duration-100 motion-reduce:fade-in-0">
            <AlertCircle className="size-3.5" />
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs text-current">
              <span className="min-w-0">
                {syncWarning} (Visual form preserves last valid state)
              </span>
              <span className="flex shrink-0 items-center gap-1">
                {formModel && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="gap-1 px-2 text-xs text-current hover:bg-warning-border/40 hover:text-current"
                    onClick={() => {
                      setYamlRevertToken((token) => token + 1);
                      setSyncWarning(null);
                    }}
                  >
                    <RotateCcw className="size-3.5" />
                    Revert to last valid
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1 px-2 text-xs text-current hover:bg-warning-border/40 hover:text-current"
                  onClick={() => {
                    setViewMode("yaml");
                    if (isMobile) setMobileTab("editor");
                  }}
                >
                  <FileCode2 className="size-3.5" />
                  Open YAML
                </Button>
              </span>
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
              <TabsList className="h-11! w-full pointer-coarse:h-11!">
                <TabsTrigger value="editor" className="min-h-9">
                  <FileEdit className="size-3.5" />
                  Editor
                </TabsTrigger>
                <TabsTrigger value="preview" className="min-h-9">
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
            <ResizableHandle
              withHandle
              className="relative z-10 w-1.5 touch-none bg-border after:absolute after:inset-y-0 after:-inset-x-2.5 after:w-auto after:translate-x-0 hover:bg-primary/60"
            />
            <ResizablePanel defaultSize="50%" minSize="25%">
              {previewPane}
            </ResizablePanel>
          </ResizablePanelGroup>
        )}
      </SidebarInset>
      {commandOpen && (
        <ErrorBoundary
          compact
          fallbackTitle="Failed to load command palette"
          onReset={() => setCommandOpen(false)}
        >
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
        </ErrorBoundary>
      )}
      {isDraggingFile && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/75 backdrop-blur-sm"
        >
          <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-primary bg-card px-8 py-6 text-center shadow-lg">
            <Upload className="size-8 text-primary" />
            <p className="text-sm font-semibold text-foreground">Drop YAML or ZIP to import</p>
            <p className="text-xs text-muted-foreground">Supports .yaml, .yml, and backup .zip</p>
          </div>
        </div>
      )}
      <Toaster theme={themeMode} position="bottom-right" />
    </>
  );
}
