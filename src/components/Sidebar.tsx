import React, { useState, useRef, useEffect } from "react";
import {
  Plus,
  Upload,
  FileText,
  Download,
  Code2,
  MoreVertical,
  Pencil,
  Copy,
  Trash2,
  Check,
  X,
} from "lucide-react";
import type { ResumeRecord } from "../utils/cvStorage";

interface SidebarProps {
  collapsed: boolean;
  resumes: ResumeRecord[];
  activeId: string;
  onSelect: (id: string) => void;
  onCreateNew: () => void;
  onImportYaml: (title: string, yaml: string) => void;
  onRename: (id: string, newTitle: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onDownloadAll: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  resumes,
  activeId,
  onSelect,
  onCreateNew,
  onImportYaml,
  onRename,
  onDuplicate,
  onDelete,
  onDownloadAll,
}) => {
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState<string>("");

  const menuRef = useRef<HTMLDivElement | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Close context menu on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpenId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  if (collapsed) {
    return null;
  }

  const startRename = (cv: ResumeRecord) => {
    setRenamingId(cv.id);
    setRenameValue(cv.title);
    setMenuOpenId(null);
  };

  const commitRename = (id: string) => {
    if (renameValue.trim()) {
      onRename(id, renameValue.trim());
    }
    setRenamingId(null);
  };

  return (
    <aside
      style={{
        width: "250px",
        flexShrink: 0,
        backgroundColor: "var(--bg-sidebar)",
        borderRight: "1px solid var(--border-color)",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        padding: "16px 12px",
        boxSizing: "border-box",
        userSelect: "none",
        transition: "width 0.15s ease",
      }}
    >
      {/* Brand Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          marginBottom: "20px",
          padding: "0 4px",
        }}
      >
        <FileText size={20} color="var(--accent)" />
        <span
          style={{
            fontWeight: 700,
            fontSize: "16px",
            color: "var(--text-primary)",
            letterSpacing: "-0.2px",
          }}
        >
          RenderCV
        </span>
        <span
          style={{
            fontSize: "11px",
            color: "var(--text-secondary)",
            background: "var(--bg-input)",
            padding: "1px 6px",
            borderRadius: "4px",
          }}
        >
          OSS
        </span>
      </div>

      {/* Action: Create New CV */}
      <button
        onClick={onCreateNew}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          width: "100%",
          padding: "8px 12px",
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-color)",
          borderRadius: "6px",
          color: "var(--text-primary)",
          fontSize: "13px",
          fontWeight: 500,
          cursor: "pointer",
          marginBottom: "10px",
        }}
      >
        <Plus size={16} />
        Create new CV
      </button>

      {/* Action: Import YAML */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".yaml,.yml"
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const title = file.name.replace(/\.(ya?ml)$/i, "");
          void file.text().then((content) => {
            onImportYaml(title, content);
          });
          e.target.value = "";
        }}
      />
      <button
        onClick={() => fileInputRef.current?.click()}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          width: "100%",
          padding: "8px 12px",
          backgroundColor: "transparent",
          border: "1px dashed var(--border-color)",
          borderRadius: "6px",
          color: "var(--text-secondary)",
          fontSize: "12px",
          fontWeight: 500,
          cursor: "pointer",
          marginBottom: "20px",
        }}
      >
        <Upload size={14} />
        Import YAML
      </button>

      {/* CV List with 3-dots Menu */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        <div
          style={{
            fontSize: "11px",
            fontWeight: 600,
            color: "var(--text-secondary)",
            textTransform: "uppercase",
            marginBottom: "8px",
            padding: "0 6px",
          }}
        >
          CVs
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          {resumes.map((cv) => {
            const isActive = cv.id === activeId;
            const isMenuOpen = menuOpenId === cv.id;
            const isRenaming = renamingId === cv.id;

            return (
              <div
                key={cv.id}
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  borderRadius: "6px",
                  backgroundColor: isActive ? "var(--bg-input)" : "transparent",
                  border: "1px solid",
                  borderColor: isActive ? "var(--border-color)" : "transparent",
                }}
              >
                {isRenaming ? (
                  <div
                    style={{ display: "flex", alignItems: "center", width: "100%", padding: "2px" }}
                  >
                    <input
                      ref={renameInputRef}
                      style={{
                        flex: 1,
                        padding: "4px 6px",
                        background: "var(--bg-card)",
                        border: "1px solid var(--accent)",
                        borderRadius: "4px",
                        color: "var(--text-primary)",
                        fontSize: "13px",
                        outline: "none",
                        minWidth: 0,
                      }}
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitRename(cv.id);
                        if (e.key === "Escape") setRenamingId(null);
                      }}
                    />
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "2px",
                        marginLeft: "4px",
                      }}
                    >
                      <button
                        onMouseDown={(e) => {
                          e.preventDefault();
                          commitRename(cv.id);
                        }}
                        title="Save rename"
                        style={{
                          background: "none",
                          border: "none",
                          color: "var(--accent)",
                          cursor: "pointer",
                          padding: "4px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Check size={14} />
                      </button>
                      <button
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setRenamingId(null);
                        }}
                        title="Cancel"
                        style={{
                          background: "none",
                          border: "none",
                          color: "var(--text-secondary)",
                          cursor: "pointer",
                          padding: "4px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => onSelect(cv.id)}
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      padding: "8px 10px",
                      background: "none",
                      color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
                      border: "none",
                      cursor: "pointer",
                      textAlign: "left",
                      fontSize: "13px",
                      fontWeight: isActive ? 600 : 400,
                      overflow: "hidden",
                    }}
                  >
                    <span
                      style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                    >
                      {cv.title || "Untitled Resume"}
                    </span>
                  </button>
                )}

                {/* 3-dots Menu Button */}
                {!isRenaming && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpenId(isMenuOpen ? null : cv.id);
                    }}
                    title="Resume options"
                    style={{
                      background: "none",
                      border: "none",
                      padding: "6px",
                      cursor: "pointer",
                      color: "var(--text-secondary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: isActive || isMenuOpen ? 1 : 0.6,
                    }}
                  >
                    <MoreVertical size={14} />
                  </button>
                )}

                {/* Dropdown Popover */}
                {isMenuOpen && (
                  <div
                    ref={menuRef}
                    style={{
                      position: "absolute",
                      right: "0",
                      top: "100%",
                      zIndex: 50,
                      backgroundColor: "var(--bg-card)",
                      border: "1px solid var(--border-color)",
                      borderRadius: "6px",
                      boxShadow:
                        "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)",
                      padding: "4px",
                      minWidth: "130px",
                    }}
                  >
                    <button onClick={() => startRename(cv)} style={menuItemStyle}>
                      <Pencil size={13} /> Rename
                    </button>
                    <button
                      onClick={() => {
                        onDuplicate(cv.id);
                        setMenuOpenId(null);
                      }}
                      style={menuItemStyle}
                    >
                      <Copy size={13} /> Duplicate
                    </button>
                    <div
                      style={{
                        height: "1px",
                        backgroundColor: "var(--border-color)",
                        margin: "4px 0",
                      }}
                    />
                    <button
                      onClick={() => {
                        setMenuOpenId(null);
                        if (confirm(`Delete "${cv.title}"?`)) {
                          onDelete(cv.id);
                        }
                      }}
                      style={{ ...menuItemStyle, color: "#ef4444" }}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom links */}
      <div
        style={{
          borderTop: "1px solid var(--border-color)",
          paddingTop: "12px",
          display: "flex",
          flexDirection: "column",
          gap: "6px",
        }}
      >
        <button
          onClick={onDownloadAll}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            background: "none",
            border: "none",
            color: "var(--text-secondary)",
            fontSize: "12px",
            cursor: "pointer",
            padding: "4px 6px",
          }}
        >
          <Download size={14} />
          Download all data
        </button>
        <a
          href="https://github.com/rendercv/rendercv"
          target="_blank"
          rel="noreferrer"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            color: "var(--text-secondary)",
            fontSize: "12px",
            textDecoration: "none",
            padding: "4px 6px",
          }}
        >
          <Code2 size={14} />
          RenderCV Core (MIT)
        </a>
      </div>
    </aside>
  );
};

const menuItemStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
  width: "100%",
  padding: "6px 8px",
  background: "none",
  border: "none",
  borderRadius: "4px",
  color: "var(--text-primary)",
  fontSize: "12px",
  cursor: "pointer",
  textAlign: "left",
};
