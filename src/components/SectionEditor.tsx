import React, { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import {
  ENTRY_TYPE_OPTIONS,
  createDefaultEntry,
  detectEntryType,
  formatSectionTitle,
  type EntryType,
} from "../utils/sectionTypes";

interface SectionEditorProps {
  sections: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  inputStyle: React.CSSProperties;
  iconBtnStyle: React.CSSProperties;
}

function parseLines(value: string): string[] {
  return value.split("\n").filter((l) => l.trim() !== "");
}

function str(val: unknown): string {
  return typeof val === "string" || typeof val === "number" ? String(val) : "";
}

function strList(val: unknown): string[] {
  return Array.isArray(val) ? val.map((item) => str(item)) : [];
}

export const SectionEditor: React.FC<SectionEditorProps> = ({
  sections,
  onChange,
  inputStyle,
  iconBtnStyle,
}) => {
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<EntryType>("normal");

  const entries = Object.entries(sections);

  const updateSection = (key: string, items: unknown[]) => {
    onChange({ ...sections, [key]: items });
  };

  const deleteSection = (key: string) => {
    const next = { ...sections };
    delete next[key];
    onChange(next);
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= entries.length) return;
    const reordered = [...entries];
    const [item] = reordered.splice(index, 1);
    reordered.splice(target, 0, item);
    onChange(Object.fromEntries(reordered));
  };

  const addSection = () => {
    const title = newTitle.trim();
    if (!title || title in sections) return;
    onChange({ ...sections, [title]: [createDefaultEntry(newType)] });
    setNewTitle("");
  };

  const updateObjEntry = (
    key: string,
    items: unknown[],
    idx: number,
    patch: Record<string, unknown>,
  ) => {
    const next = [...items];
    const current =
      next[idx] && typeof next[idx] === "object" ? (next[idx] as Record<string, unknown>) : {};
    next[idx] = { ...current, ...patch };
    updateSection(key, next);
  };

  const renderEntryFields = (
    key: string,
    items: unknown[],
    type: EntryType,
    item: unknown,
    idx: number,
  ) => {
    if (type === "text") {
      return (
        <textarea
          style={{ ...inputStyle, minHeight: "56px", fontFamily: "inherit", resize: "vertical" }}
          placeholder="Paragraph text (Markdown supported)"
          value={str(item)}
          onChange={(e) => {
            const next = [...items];
            next[idx] = e.target.value;
            updateSection(key, next);
          }}
        />
      );
    }

    const obj = item && typeof item === "object" ? (item as Record<string, unknown>) : {};

    if (type === "bullet" || type === "numbered" || type === "reversed_numbered") {
      const field = type;
      return (
        <input
          style={inputStyle}
          placeholder="Entry text"
          value={str(obj[field])}
          onChange={(e) => updateObjEntry(key, items, idx, { [field]: e.target.value })}
        />
      );
    }

    if (type === "one_line") {
      return (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "8px" }}>
          <input
            style={inputStyle}
            placeholder="Label (e.g. Languages)"
            value={str(obj.label)}
            onChange={(e) => updateObjEntry(key, items, idx, { label: e.target.value })}
          />
          <input
            style={inputStyle}
            placeholder="Details (e.g. Python, TypeScript)"
            value={str(obj.details)}
            onChange={(e) => updateObjEntry(key, items, idx, { details: e.target.value })}
          />
        </div>
      );
    }

    if (type === "publication") {
      return (
        <>
          <input
            style={inputStyle}
            placeholder="Title"
            value={str(obj.title)}
            onChange={(e) => updateObjEntry(key, items, idx, { title: e.target.value })}
          />
          <input
            style={inputStyle}
            placeholder="Authors (comma-separated, wrap yours in *Name*)"
            value={strList(obj.authors).join(", ")}
            onChange={(e) =>
              updateObjEntry(key, items, idx, {
                authors: e.target.value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
            <input
              style={inputStyle}
              placeholder="Journal / Venue"
              value={str(obj.journal)}
              onChange={(e) => updateObjEntry(key, items, idx, { journal: e.target.value })}
            />
            <input
              style={inputStyle}
              placeholder="Date (e.g. 2024-05)"
              value={str(obj.date)}
              onChange={(e) => updateObjEntry(key, items, idx, { date: e.target.value })}
            />
            <input
              style={inputStyle}
              placeholder="DOI or URL"
              value={str(obj.doi || obj.url)}
              onChange={(e) => updateObjEntry(key, items, idx, { doi: e.target.value })}
            />
          </div>
          <textarea
            style={{ ...inputStyle, minHeight: "48px", fontFamily: "inherit", resize: "vertical" }}
            placeholder="Summary (optional)"
            value={str(obj.summary)}
            onChange={(e) => updateObjEntry(key, items, idx, { summary: e.target.value })}
          />
        </>
      );
    }

    // Shared complex entries: experience, education, normal
    return (
      <>
        {type === "experience" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            <input
              style={inputStyle}
              placeholder="Company"
              value={str(obj.company)}
              onChange={(e) => updateObjEntry(key, items, idx, { company: e.target.value })}
            />
            <input
              style={inputStyle}
              placeholder="Position"
              value={str(obj.position)}
              onChange={(e) => updateObjEntry(key, items, idx, { position: e.target.value })}
            />
          </div>
        )}
        {type === "education" && (
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "8px" }}>
            <input
              style={inputStyle}
              placeholder="Institution"
              value={str(obj.institution)}
              onChange={(e) => updateObjEntry(key, items, idx, { institution: e.target.value })}
            />
            <input
              style={inputStyle}
              placeholder="Area / Major"
              value={str(obj.area)}
              onChange={(e) => updateObjEntry(key, items, idx, { area: e.target.value })}
            />
            <input
              style={inputStyle}
              placeholder="Degree"
              value={str(obj.degree)}
              onChange={(e) => updateObjEntry(key, items, idx, { degree: e.target.value })}
            />
          </div>
        )}
        {type === "normal" && (
          <input
            style={inputStyle}
            placeholder="Name / Title"
            value={str(obj.name)}
            onChange={(e) => updateObjEntry(key, items, idx, { name: e.target.value })}
          />
        )}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
          <input
            style={inputStyle}
            placeholder="Date (e.g. 2023-01 to Present)"
            value={str(obj.date)}
            onChange={(e) => updateObjEntry(key, items, idx, { date: e.target.value })}
          />
          <input
            style={inputStyle}
            placeholder="Location (optional)"
            value={str(obj.location)}
            onChange={(e) => updateObjEntry(key, items, idx, { location: e.target.value })}
          />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
          <input
            style={inputStyle}
            placeholder="Start date (YYYY-MM, optional)"
            value={str(obj.start_date)}
            onChange={(e) => updateObjEntry(key, items, idx, { start_date: e.target.value })}
          />
          <input
            style={inputStyle}
            placeholder="End date (YYYY-MM or present)"
            value={str(obj.end_date)}
            onChange={(e) => updateObjEntry(key, items, idx, { end_date: e.target.value })}
          />
        </div>
        {type === "normal" && (
          <input
            style={inputStyle}
            placeholder="Summary (optional)"
            value={str(obj.summary)}
            onChange={(e) => updateObjEntry(key, items, idx, { summary: e.target.value })}
          />
        )}
        <textarea
          style={{ ...inputStyle, minHeight: "64px", fontFamily: "inherit", resize: "vertical" }}
          placeholder="Bullet points (one per line)"
          value={strList(obj.highlights).join("\n")}
          onChange={(e) =>
            updateObjEntry(key, items, idx, { highlights: parseLines(e.target.value) })
          }
        />
      </>
    );
  };

  return (
    <>
      {entries.map(([key, rawItems], sectionIdx) => {
        const items = Array.isArray(rawItems) ? rawItems : [];
        const entryType = detectEntryType(items);

        return (
          <div
            key={key}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              borderTop: "1px solid var(--border-color)",
              paddingTop: "16px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>
                  {formatSectionTitle(key)}
                </span>
                <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                  ({entryType})
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <button
                  onClick={() => moveSection(sectionIdx, -1)}
                  disabled={sectionIdx === 0}
                  title="Move section up"
                  style={{ ...iconBtnStyle, opacity: sectionIdx === 0 ? 0.35 : 1 }}
                >
                  <ArrowUp size={13} color="var(--text-secondary)" />
                </button>
                <button
                  onClick={() => moveSection(sectionIdx, 1)}
                  disabled={sectionIdx === entries.length - 1}
                  title="Move section down"
                  style={{ ...iconBtnStyle, opacity: sectionIdx === entries.length - 1 ? 0.35 : 1 }}
                >
                  <ArrowDown size={13} color="var(--text-secondary)" />
                </button>
                <button
                  onClick={() => updateSection(key, [...items, createDefaultEntry(entryType)])}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    background: "none",
                    border: "none",
                    color: "var(--accent)",
                    cursor: "pointer",
                    fontSize: "12px",
                    padding: "4px 6px",
                  }}
                >
                  <Plus size={14} /> Add
                </button>
                <button
                  onClick={() => deleteSection(key)}
                  title={`Delete ${key} section`}
                  style={iconBtnStyle}
                >
                  <Trash2 size={13} color="#f87171" />
                </button>
              </div>
            </div>

            {items.map((item, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: "var(--bg-input)",
                  borderRadius: "6px",
                  padding: "12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  border: "1px solid var(--border-color)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    onClick={() =>
                      updateSection(
                        key,
                        items.filter((_, i) => i !== idx),
                      )
                    }
                    title="Remove entry"
                    style={iconBtnStyle}
                  >
                    <Trash2 size={13} color="#f87171" />
                  </button>
                </div>
                {renderEntryFields(key, items, entryType, item, idx)}
              </div>
            ))}
          </div>
        );
      })}

      {/* Add new section */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          alignItems: "center",
          borderTop: "1px solid var(--border-color)",
          paddingTop: "16px",
        }}
      >
        <input
          style={inputStyle}
          placeholder="New section title (e.g. projects, skills)"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") addSection();
          }}
        />
        <select
          style={{ ...inputStyle, width: "180px", flexShrink: 0 }}
          value={newType}
          onChange={(e) => setNewType(e.target.value as EntryType)}
        >
          {ENTRY_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          onClick={addSection}
          disabled={!newTitle.trim() || newTitle.trim() in sections}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            background: "var(--accent)",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            padding: "8px 12px",
            fontSize: "12px",
            fontWeight: 500,
            cursor: !newTitle.trim() || newTitle.trim() in sections ? "not-allowed" : "pointer",
            opacity: !newTitle.trim() || newTitle.trim() in sections ? 0.5 : 1,
            flexShrink: 0,
          }}
        >
          <Plus size={14} /> Section
        </button>
      </div>
    </>
  );
};
