import React, { useState, useEffect } from "react";
import {
  Download,
  AlertCircle,
  CheckCircle2,
  PanelLeft,
  Sun,
  Moon,
  Minus,
  Plus,
  Undo2,
  Redo2,
} from "lucide-react";
import { Sidebar } from "./components/Sidebar";
import { VisualEditor } from "./components/VisualEditor";
import { PdfPreview } from "./components/PdfPreview";
import { ToggleSwitch } from "./components/design/ToggleSwitch";
import {
  yamlToModel,
  modelToYaml,
  type RenderCVFormModel,
  type EditorTab,
} from "./utils/yamlAdapter";
import { slugifyFilename, downloadText, downloadUrl } from "./utils/download";
import { useTheme } from "./hooks/useTheme";
import { useSplitPane } from "./hooks/useSplitPane";
import { useZoom } from "./hooks/useZoom";
import { useResumes } from "./hooks/useResumes";
import { useCvRenderer } from "./hooks/useCvRenderer";

export default function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem("rendercv_sidebar_collapsed") === "true";
  });
  const [activeTab, setActiveTab] = useState<EditorTab>("CV");
  const [viewMode, setViewMode] = useState<"form" | "yaml">("form");

  const { themeMode, effectiveTheme, cycleTheme } = useTheme();
  const { leftSplit, containerRef, startResizing } = useSplitPane();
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
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("rendercv_sidebar_collapsed", String(next));
      return next;
    });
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

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        width: "100vw",
        background: "var(--bg-page)",
        overflow: "hidden",
      }}
    >
      {/* 1. Left Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        resumes={resumes}
        activeId={activeResumeId}
        onSelect={selectResume}
        onCreateNew={createResume}
        onImportYaml={importResume}
        onRename={renameResume}
        onDuplicate={duplicateResume}
        onDelete={deleteResume}
        onDownloadAll={handleDownloadAll}
      />

      {/* Center + Right Pane */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          height: "100%",
          overflow: "hidden",
          minWidth: 0,
        }}
      >
        {/* Top Navbar */}
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 16px",
            backgroundColor: "var(--bg-header)",
            borderBottom: "1px solid var(--border-color)",
            height: "48px",
            boxSizing: "border-box",
          }}
        >
          {/* Left tools: Sidebar Toggle + Undo / Redo */}
          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <button
              onClick={toggleSidebar}
              title={sidebarCollapsed ? "Open Sidebar" : "Close Sidebar"}
              style={toolBtnStyle}
            >
              <PanelLeft size={18} color="var(--text-secondary)" />
            </button>
            <div
              style={{
                width: "1px",
                height: "18px",
                backgroundColor: "var(--border-color)",
                margin: "0 4px",
              }}
            />
            <button
              onClick={handleUndo}
              disabled={currentHistory.past.length === 0}
              title="Undo"
              style={{
                ...toolBtnStyle,
                opacity: currentHistory.past.length === 0 ? 0.35 : 1,
                cursor: currentHistory.past.length === 0 ? "not-allowed" : "pointer",
              }}
            >
              <Undo2 size={16} color="var(--text-secondary)" />
            </button>
            <button
              onClick={handleRedo}
              disabled={currentHistory.future.length === 0}
              title="Redo"
              style={{
                ...toolBtnStyle,
                opacity: currentHistory.future.length === 0 ? 0.35 : 1,
                cursor: currentHistory.future.length === 0 ? "not-allowed" : "pointer",
              }}
            >
              <Redo2 size={16} color="var(--text-secondary)" />
            </button>
          </div>

          {/* Right tools: YAML toggle, Zoom (- 100% +), Download, Theme Toggle */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {/* YAML Toggle */}
            <label
              htmlFor="yaml-view-toggle"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "13px",
                fontWeight: 500,
                color: "var(--text-secondary)",
                cursor: "pointer",
                userSelect: "none",
              }}
            >
              <ToggleSwitch
                id="yaml-view-toggle"
                checked={viewMode === "yaml"}
                onChange={(checked) => setViewMode(checked ? "yaml" : "form")}
              />
              <span>YAML</span>
            </label>

            <div style={{ width: "1px", height: "18px", backgroundColor: "var(--border-color)" }} />

            {/* Zoom Controls (- 100% +) */}
            <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <button onClick={zoomOut} title="Zoom Out" style={toolBtnStyle}>
                <Minus size={14} color="var(--text-secondary)" />
              </button>
              <button
                onClick={resetZoom}
                title="Fit width (reset zoom)"
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "var(--text-primary)",
                  cursor: "pointer",
                  padding: "4px 6px",
                  minWidth: "44px",
                  textAlign: "center",
                }}
              >
                {fitWidth ? "Fit" : `${zoom}%`}
              </button>
              <button onClick={zoomIn} title="Zoom In" style={toolBtnStyle}>
                <Plus size={14} color="var(--text-secondary)" />
              </button>
            </div>

            <div style={{ width: "1px", height: "18px", backgroundColor: "var(--border-color)" }} />

            {/* Export Buttons: YAML, TYP, PDF */}
            <button
              onClick={handleDownloadYaml}
              disabled={!activeResume}
              title="Download YAML"
              style={{
                ...toolBtnStyle,
                fontSize: "11px",
                fontWeight: 600,
                color: "var(--text-secondary)",
                border: "1px solid var(--border-color)",
                borderRadius: "6px",
                padding: "5px 8px",
                opacity: !activeResume ? 0.4 : 1,
              }}
            >
              YAML
            </button>
            <button
              onClick={handleDownloadTypst}
              disabled={!typstSource}
              title="Download Typst (.typ)"
              style={{
                ...toolBtnStyle,
                fontSize: "11px",
                fontWeight: 600,
                color: "var(--text-secondary)",
                border: "1px solid var(--border-color)",
                borderRadius: "6px",
                padding: "5px 8px",
                opacity: !typstSource ? 0.4 : 1,
                cursor: !typstSource ? "not-allowed" : "pointer",
              }}
            >
              TYP
            </button>
            <button
              onClick={handleDownloadPdf}
              disabled={!pdfUrl}
              title="Download PDF"
              style={{
                ...toolBtnStyle,
                background: pdfUrl ? "var(--bg-input)" : "transparent",
                border: "1px solid var(--border-color)",
                borderRadius: "6px",
                opacity: !pdfUrl ? 0.4 : 1,
                cursor: !pdfUrl ? "not-allowed" : "pointer",
                padding: "6px 10px",
              }}
            >
              <Download size={16} color="var(--text-primary)" />
            </button>

            {/* Theme Toggle (Sun / Moon) */}
            <button
              onClick={cycleTheme}
              title={`Theme: ${themeMode} (click to toggle)`}
              style={{
                ...toolBtnStyle,
                background: "var(--bg-input)",
                border: "1px solid var(--border-color)",
                borderRadius: "6px",
                padding: "6px",
              }}
            >
              {effectiveTheme === "dark" ? (
                <Moon size={16} color="var(--text-primary)" />
              ) : (
                <Sun size={16} color="var(--text-primary)" />
              )}
            </button>
          </div>
        </header>

        {/* Sync Warning Banner */}
        {syncWarning && (
          <div
            style={{
              background: "#fef3c7",
              color: "#92400e",
              borderBottom: "1px solid #fde68a",
              padding: "6px 16px",
              fontSize: "12px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <AlertCircle size={14} />
            <span>{syncWarning} (Visual form preserves last valid state)</span>
          </div>
        )}

        {/* Main Split: Center Editor + Resizer Divider + Right Preview */}
        <div
          ref={containerRef}
          style={{
            display: "flex",
            flex: 1,
            overflow: "hidden",
            position: "relative",
          }}
        >
          {/* Left / Center Editor Pane */}
          <div
            style={{
              width: `${leftSplit}%`,
              display: "flex",
              flexDirection: "column",
              height: "100%",
              overflow: "hidden",
            }}
          >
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
              <div style={{ padding: "20px", color: "var(--text-secondary)" }}>
                Loading editor...
              </div>
            )}
          </div>

          {/* Draggable Divider Handle Bar */}
          <div
            onMouseDown={startResizing}
            style={{
              width: "6px",
              cursor: "col-resize",
              backgroundColor: "var(--border-color)",
              transition: "background-color 0.15s",
              zIndex: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--accent)")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "var(--border-color)")}
          >
            <div
              style={{
                width: "2px",
                height: "24px",
                backgroundColor: "var(--text-secondary)",
                borderRadius: "1px",
              }}
            />
          </div>

          {/* Right Preview Pane */}
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              backgroundColor: "var(--preview-bg)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "6px 16px",
                backgroundColor: "var(--bg-header)",
                borderBottom: "1px solid var(--border-color)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: "12px",
                color: "var(--text-secondary)",
              }}
            >
              <span>Preview</span>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {loading && (
                  <span style={{ color: "var(--accent)" }}>
                    {progress?.message || "Building PDF..."}
                  </span>
                )}
                {lastRendered && !loading && (
                  <span
                    style={{ display: "flex", alignItems: "center", gap: "4px", color: "#10b981" }}
                  >
                    <CheckCircle2 size={12} /> {lastRendered.toLocaleTimeString()}
                  </span>
                )}
              </div>
            </div>

            <div
              ref={previewScrollRef}
              style={{
                flex: 1,
                position: "relative",
                overflow: "hidden",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              {error && (
                <div
                  style={{
                    position: "absolute",
                    top: 10,
                    left: 10,
                    right: 10,
                    background: "#fef2f2",
                    color: "#991b1b",
                    border: "1px solid #fecaca",
                    borderRadius: "6px",
                    padding: "10px 14px",
                    fontSize: "12px",
                    maxHeight: "180px",
                    overflowY: "auto",
                    whiteSpace: "pre-wrap",
                    fontFamily: "monospace",
                    display: "flex",
                    gap: "8px",
                    zIndex: 20,
                  }}
                >
                  <AlertCircle size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <div>{error}</div>
                </div>
              )}

              {pdfUrl ? (
                <PdfPreview
                  pdfUrl={pdfUrl}
                  viewParam={fitWidth ? "view=FitH" : `zoom=${zoom}`}
                  onReleaseUrl={releasePdfUrl}
                />
              ) : (
                <div style={{ color: "var(--text-secondary)", fontSize: "14px" }}>
                  {loading
                    ? progress?.message || "Generating initial PDF preview..."
                    : "No preview available"}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const toolBtnStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  cursor: "pointer",
  padding: "6px",
  borderRadius: "4px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  transition: "background 0.15s",
};
