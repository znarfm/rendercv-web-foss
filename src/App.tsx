import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Download,
  AlertCircle,
  CheckCircle2,
  PanelLeft,
  Undo2,
  Redo2,
  Sun,
  Moon,
  Minus,
  Plus,
} from "lucide-react";
import { Sidebar } from "./components/Sidebar";
import { VisualEditor } from "./components/VisualEditor";
import {
  yamlToModel,
  modelToYaml,
  type RenderCVFormModel,
  type EditorTab,
} from "./utils/yamlAdapter";
import {
  type ThemeMode,
  getNextTheme,
  resolveEffectiveTheme,
  getNextZoom,
  getPrevZoom,
} from "./utils/themeAndZoom";
import {
  type ResumeRecord,
  loadStoredResumes,
  saveStoredResumes,
  getStoredActiveId,
  setStoredActiveId,
  createResumeRecord,
  duplicateResumeRecord,
  renameResumeRecord,
  deleteResumeRecord,
} from "./utils/cvStorage";
import { STARTER_TEMPLATE_YAML } from "./config/options";

export default function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem("rendercv_sidebar_collapsed") === "true";
  });
  const [activeTab, setActiveTab] = useState<EditorTab>("CV");
  const [viewMode, setViewMode] = useState<"form" | "yaml">("form");
  const [syncWarning, setSyncWarning] = useState<string | null>(null);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("rendercv_sidebar_collapsed", String(next));
      return next;
    });
  };

  // Theme state
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    return (localStorage.getItem("rendercv_theme_mode") as ThemeMode) || "system";
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const effectiveTheme = resolveEffectiveTheme(themeMode, systemPrefersDark);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", effectiveTheme);
    localStorage.setItem("rendercv_theme_mode", themeMode);
  }, [themeMode, effectiveTheme]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Panel Resizer state
  const [leftSplit, setLeftSplit] = useState<number>(() => {
    const saved = localStorage.getItem("rendercv_split");
    return saved ? Number(saved) : 50;
  });
  const isDragging = useRef<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const startResizing = useCallback(() => {
    isDragging.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const newPercent = ((e.clientX - rect.left) / rect.width) * 100;
      if (newPercent >= 25 && newPercent <= 75) {
        setLeftSplit(newPercent);
        localStorage.setItem("rendercv_split", String(newPercent));
      }
    };

    const onMouseUp = () => {
      isDragging.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  }, []);

  // Zoom state
  const [zoom, setZoom] = useState<number>(() => {
    const saved = localStorage.getItem("rendercv_zoom");
    return saved ? Math.min(200, Math.max(50, Number(saved))) : 100;
  });

  const updateZoom = (valOrFn: number | ((prev: number) => number)) => {
    setZoom((prev) => {
      const next = typeof valOrFn === "function" ? valOrFn(prev) : valOrFn;
      const clamped = Math.round(Math.min(200, Math.max(50, next)));
      localStorage.setItem("rendercv_zoom", String(clamped));
      return clamped;
    });
  };

  const previewScrollRef = useRef<HTMLDivElement | null>(null);

  // Wheel & touchpad pinch-to-zoom listener
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      // Check if mouse is hovering over the preview pane
      const el = previewScrollRef.current;
      if (!el || !el.contains(e.target as Node)) return;

      // Ctrl key is true for pinch-to-zoom on touchpads or Ctrl+Scroll
      if (e.ctrlKey) {
        e.preventDefault();
        const delta = e.deltaY * -0.5;
        updateZoom((curr) => curr + delta);
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => window.removeEventListener("wheel", handleWheel);
  }, []);

  // Resume Manager state
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [activeResumeId, setActiveResumeId] = useState<string>("");

  const [yamlContent, setYamlContent] = useState<string>("");
  const [formModel, setFormModel] = useState<RenderCVFormModel | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRendered, setLastRendered] = useState<Date | null>(null);

  const debounceTimeout = useRef<number | null>(null);

  const triggerRender = useCallback(async (contentToRender: string) => {
    if (!contentToRender.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ yaml_content: contentToRender }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: "Unknown error" }));
        setError(errorData.detail || "Rendering failed");
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setLastRendered(new Date());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadResumeContent = useCallback((rawYaml: string, triggerNow = false) => {
    setYamlContent(rawYaml);
    const { model, error: parseError } = yamlToModel(rawYaml);
    if (parseError) {
      setSyncWarning(parseError);
    } else if (model) {
      setFormModel(model);
      setSyncWarning(null);
    }

    if (triggerNow) {
      void triggerRender(rawYaml);
    } else {
      if (debounceTimeout.current) window.clearTimeout(debounceTimeout.current);
      debounceTimeout.current = window.setTimeout(() => {
        void triggerRender(rawYaml);
      }, 1500);
    }
  }, [triggerRender]);

  // Initial load
  useEffect(() => {
    const stored = loadStoredResumes();
    const storedActive = getStoredActiveId();

    if (stored.length > 0) {
      setResumes(stored);
      const active = stored.find((r) => r.id === storedActive) || stored[0];
      setActiveResumeId(active.id);
      loadResumeContent(active.yaml, true);
      return;
    }

    // First visit: fetch initial CV from backend or fallback to starter template
    fetch("/api/initial-cv")
      .then((res) => res.json())
      .then((data) => {
        const initialYaml = data.yaml_content || STARTER_TEMPLATE_YAML;
        const initialRecord = createResumeRecord("My Resume", initialYaml);
        const list = [initialRecord];
        setResumes(list);
        setActiveResumeId(initialRecord.id);
        saveStoredResumes(list);
        setStoredActiveId(initialRecord.id);
        loadResumeContent(initialYaml, true);
      })
      .catch((err) => {
        console.error("Failed to load initial CV:", err);
        const fallback = createResumeRecord("My Resume", STARTER_TEMPLATE_YAML);
        setResumes([fallback]);
        setActiveResumeId(fallback.id);
        saveStoredResumes([fallback]);
        setStoredActiveId(fallback.id);
        loadResumeContent(STARTER_TEMPLATE_YAML, true);
      });
  }, [loadResumeContent]);

  // Form change updates active resume in list and storage
  const handleFormChange = (updatedModel: RenderCVFormModel) => {
    setFormModel(updatedModel);
    const newYaml = modelToYaml(updatedModel);
    setYamlContent(newYaml);
    setSyncWarning(null);

    setResumes((prev) => {
      const next = prev.map((r) =>
        r.id === activeResumeId ? { ...r, yaml: newYaml, updatedAt: new Date().toISOString() } : r
      );
      saveStoredResumes(next);
      return next;
    });

    if (debounceTimeout.current) window.clearTimeout(debounceTimeout.current);
    debounceTimeout.current = window.setTimeout(() => {
      void triggerRender(newYaml);
    }, 1500);
  };

  const handleSelectResume = (id: string) => {
    if (id === activeResumeId) return;
    const target = resumes.find((r) => r.id === id);
    if (!target) return;

    setActiveResumeId(id);
    setStoredActiveId(id);
    loadResumeContent(target.yaml, true);
  };

  const handleCreateNew = () => {
    const fresh = createResumeRecord("New Resume", STARTER_TEMPLATE_YAML);
    const updated = [...resumes, fresh];
    setResumes(updated);
    setActiveResumeId(fresh.id);
    saveStoredResumes(updated);
    setStoredActiveId(fresh.id);
    loadResumeContent(fresh.yaml, true);
  };

  const handleDuplicate = (id: string) => {
    const { updated, newId } = duplicateResumeRecord(resumes, id);
    setResumes(updated);
    setActiveResumeId(newId);
    saveStoredResumes(updated);
    setStoredActiveId(newId);
    const target = updated.find((r) => r.id === newId);
    if (target) loadResumeContent(target.yaml, true);
  };

  const handleRename = (id: string, newTitle: string) => {
    const updated = renameResumeRecord(resumes, id, newTitle);
    setResumes(updated);
    saveStoredResumes(updated);
  };

  const handleDelete = (id: string) => {
    const { updated, nextActiveId } = deleteResumeRecord(resumes, id);
    setResumes(updated);
    saveStoredResumes(updated);

    if (id === activeResumeId) {
      setActiveResumeId(nextActiveId);
      setStoredActiveId(nextActiveId);
      const nextTarget = updated.find((r) => r.id === nextActiveId);
      if (nextTarget) loadResumeContent(nextTarget.yaml, true);
    }
  };

  const handleDownloadPdf = () => {
    if (!pdfUrl) return;
    const active = resumes.find((r) => r.id === activeResumeId);
    const filename = active?.title ? `${active.title.toLowerCase().replace(/\s+/g, "_")}.pdf` : "resume.pdf";
    const a = document.createElement("a");
    a.href = pdfUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadYaml = () => {
    const active = resumes.find((r) => r.id === activeResumeId);
    const filename = active?.title ? `${active.title.toLowerCase().replace(/\s+/g, "_")}.yaml` : "cv.yaml";
    const blob = new Blob([yamlContent], { type: "text/yaml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: "flex", height: "100vh", width: "100vw", background: "var(--bg-page)", overflow: "hidden" }}>
      {/* 1. Left Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        resumes={resumes}
        activeId={activeResumeId}
        onSelect={handleSelectResume}
        onCreateNew={handleCreateNew}
        onRename={handleRename}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
        onImportPdfClick={() => {
          alert("Import from PDF is a planned feature! Use 'Import YAML' or paste YAML directly.");
        }}
        onDownloadAll={handleDownloadYaml}
      />

      {/* Center + Right Pane */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", height: "100%", overflow: "hidden", minWidth: 0 }}>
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
          {/* Left tools: Sidebar Toggle + Undo/Redo */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              onClick={toggleSidebar}
              title={sidebarCollapsed ? "Open Sidebar" : "Close Sidebar"}
              style={toolBtnStyle}
            >
              <PanelLeft size={18} color="var(--text-secondary)" />
            </button>
            <div style={{ width: "1px", height: "18px", backgroundColor: "var(--border-color)", margin: "0 2px" }} />
            <button title="Undo" style={{ ...toolBtnStyle, opacity: 0.5, cursor: "not-allowed" }}>
              <Undo2 size={16} color="var(--text-secondary)" />
            </button>
            <button title="Redo" style={{ ...toolBtnStyle, opacity: 0.5, cursor: "not-allowed" }}>
              <Redo2 size={16} color="var(--text-secondary)" />
            </button>
          </div>

          {/* Right tools: YAML toggle, Zoom (- 100% +), Download, Theme Toggle */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {/* YAML Toggle Pill */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 500, color: "var(--text-secondary)" }}>
              <div
                onClick={() => setViewMode(viewMode === "form" ? "yaml" : "form")}
                style={{
                  width: "36px",
                  height: "20px",
                  borderRadius: "12px",
                  backgroundColor: viewMode === "yaml" ? "var(--accent)" : "var(--border-color)",
                  position: "relative",
                  cursor: "pointer",
                  transition: "background 0.2s",
                }}
              >
                <div
                  style={{
                    width: "16px",
                    height: "16px",
                    borderRadius: "50%",
                    backgroundColor: "#ffffff",
                    position: "absolute",
                    top: "2px",
                    left: viewMode === "yaml" ? "18px" : "2px",
                    transition: "left 0.2s",
                  }}
                />
              </div>
              <span style={{ userSelect: "none" }}>YAML</span>
            </div>

            <div style={{ width: "1px", height: "18px", backgroundColor: "var(--border-color)" }} />

            {/* Zoom Controls (- 100% +) */}
            <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <button
                onClick={() => updateZoom(getPrevZoom(zoom))}
                title="Zoom Out"
                style={toolBtnStyle}
              >
                <Minus size={14} color="var(--text-secondary)" />
              </button>
              <button
                onClick={() => updateZoom(100)}
                title="Reset Zoom"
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
                {zoom}%
              </button>
              <button
                onClick={() => updateZoom(getNextZoom(zoom))}
                title="Zoom In"
                style={toolBtnStyle}
              >
                <Plus size={14} color="var(--text-secondary)" />
              </button>
            </div>

            <div style={{ width: "1px", height: "18px", backgroundColor: "var(--border-color)" }} />

            {/* Download Button */}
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
              onClick={() => setThemeMode(getNextTheme(themeMode))}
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
                model={formModel}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                viewMode={viewMode}
                effectiveTheme={effectiveTheme}
                onChange={handleFormChange}
                onTabYamlError={setSyncWarning}
              />
            ) : (
              <div style={{ padding: "20px", color: "var(--text-secondary)" }}>Loading editor...</div>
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
            <div style={{ width: "2px", height: "24px", backgroundColor: "var(--text-secondary)", borderRadius: "1px" }} />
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
                {loading && <span style={{ color: "var(--accent)" }}>Building PDF...</span>}
                {lastRendered && !loading && (
                  <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#10b981" }}>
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
                overflow: "auto",
                display: "flex",
                justifyContent: "center",
                alignItems: "flex-start",
                padding: "24px",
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
                <div
                  style={{
                    transform: `scale(${zoom / 100})`,
                    transformOrigin: "top center",
                    transition: "transform 0.15s ease",
                    display: "inline-block",
                  }}
                >
                  <div
                    style={{
                      width: "800px",
                      height: "1050px",
                      boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
                      borderRadius: "4px",
                      backgroundColor: "#ffffff",
                      overflow: "hidden",
                    }}
                  >
                    <iframe
                      src={`${pdfUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                      title="RenderCV Preview"
                      style={{ width: "100%", height: "100%", border: "none", pointerEvents: "none" }}
                    />
                  </div>
                </div>
              ) : (
                <div style={{ color: "var(--text-secondary)", fontSize: "14px", marginTop: "40px" }}>
                  {loading ? "Generating initial PDF preview..." : "No preview available"}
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
