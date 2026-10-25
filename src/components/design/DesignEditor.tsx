import React, { useState } from "react";
import type { RenderCVFormModel } from "../../utils/yamlAdapter";
import { THEME_OPTIONS, FONT_OPTIONS } from "../../config/options";
import { DimensionInput } from "./DimensionInput";
import { ColorPickerField } from "./ColorPickerField";
import { ToggleSwitch } from "./ToggleSwitch";
import {
  ChevronLeft,
  ChevronRight,
  AlignLeft,
  AlignJustify,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface DesignEditorProps {
  model: RenderCVFormModel;
  onChange: (updated: RenderCVFormModel) => void;
}

const BULLET_OPTIONS = [
  { glyph: "•", label: "bullet" },
  { glyph: "▪", label: "square" },
  { glyph: "◆", label: "diamond" },
  { glyph: "★", label: "star" },
  { glyph: "-", label: "dash" },
  { glyph: "○", label: "circle" },
];

const SECTION_TITLE_STYLES = [
  { id: "with_partial_line", label: "T —" },
  { id: "with_full_line", label: "T ___" },
  { id: "without_line", label: "T" },
  { id: "centered_with_partial_line", label: "— T —" },
  { id: "centered_without_line", label: "Centered" },
];

export const DesignEditor: React.FC<DesignEditorProps> = ({ model, onChange }) => {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const design = (model.design || {}) as Record<string, any>;

  const update = (patch: Record<string, any>) => {
    onChange({
      ...model,
      design: {
        ...model.design,
        ...patch,
      },
    });
  };

  const updateDeep = (key: string, patch: Record<string, any>) => {
    onChange({
      ...model,
      design: {
        ...model.design,
        [key]: {
          ...((model.design as any)?.[key] || {}),
          ...patch,
        },
      },
    });
  };

  const updateTypography = (patch: Record<string, any>) => {
    updateDeep("typography", patch);
  };

  const updateTypographySub = (subKey: "bold" | "small_caps" | "font_family" | "font_size", patch: Record<string, any>) => {
    const currentTypo = (model.design as any)?.typography || {};
    onChange({
      ...model,
      design: {
        ...model.design,
        typography: {
          ...currentTypo,
          [subKey]: {
            ...(currentTypo[subKey] || {}),
            ...patch,
          },
        },
      },
    });
  };

  // Theme carousel selector
  const currentTheme = String(design.theme || "classic");
  const currentThemeIdx = Math.max(
    0,
    THEME_OPTIONS.findIndex((t) => t.value === currentTheme)
  );

  const handlePrevTheme = () => {
    const prevIdx = (currentThemeIdx - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length;
    update({ theme: THEME_OPTIONS[prevIdx].value });
  };

  const handleNextTheme = () => {
    const nextIdx = (currentThemeIdx + 1) % THEME_OPTIONS.length;
    update({ theme: THEME_OPTIONS[nextIdx].value });
  };

  const typo = design.typography || {};

  // Font carousel selector helper
  const renderFontCycle = (
    label: string,
    val: string,
    onSet: (v: string) => void
  ) => {
    const idx = Math.max(0, FONT_OPTIONS.findIndex((f) => f.value === val));
    return (
      <div style={rowStyle}>
        <span style={labelStyle}>{label}</span>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            onClick={() => {
              const prev = (idx - 1 + FONT_OPTIONS.length) % FONT_OPTIONS.length;
              onSet(FONT_OPTIONS[prev].value);
            }}
            style={navArrowBtn}
          >
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontSize: "13px", fontWeight: 500, minWidth: "110px", textAlign: "center" }}>
            {FONT_OPTIONS[idx]?.value || val || "Source Sans 3"}
          </span>
          <button
            type="button"
            onClick={() => {
              const next = (idx + 1) % FONT_OPTIONS.length;
              onSet(FONT_OPTIONS[next].value);
            }}
            style={navArrowBtn}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div style={{ maxWidth: "640px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* 1. Theme Header Bar */}
      <div style={rowStyle}>
        <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>Theme</span>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button type="button" onClick={handlePrevTheme} style={navArrowBtn}>
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-primary)", minWidth: "150px", textAlign: "center" }}>
            {THEME_OPTIONS[currentThemeIdx]?.label || currentTheme}
          </span>
          <button type="button" onClick={handleNextTheme} style={navArrowBtn}>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* 2. PAGE Section */}
      <div>
        <div style={sectionTitleStyle}>PAGE</div>
        <div style={rowStyle}>
          <span style={labelStyle}>Page Size</span>
          <div style={{ display: "flex", gap: "4px" }}>
            {[
              { id: "a4", label: "A4" },
              { id: "us-letter", label: "US Letter" },
            ].map(({ id, label }) => {
              const currentSize = design.page?.size || (design.page_size === "a4" ? "a4" : "us-letter");
              const isSelected = currentSize === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateDeep("page", { size: id })}
                  style={{
                    padding: "4px 10px",
                    borderRadius: "4px",
                    fontSize: "12px",
                    fontWeight: isSelected ? 600 : 400,
                    border: "none",
                    background: isSelected ? "var(--accent-subtle, #f3e8ff)" : "transparent",
                    color: isSelected ? "var(--accent, #7c3aed)" : "var(--text-secondary)",
                    cursor: "pointer",
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div style={rowStyle}>
          <span style={labelStyle}>Top Margin</span>
          <DimensionInput
            value={design.page?.top_margin || "0.4in"}
            onChange={(val) => updateDeep("page", { top_margin: val })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Bottom Margin</span>
          <DimensionInput
            value={design.page?.bottom_margin || "0.4in"}
            onChange={(val) => updateDeep("page", { bottom_margin: val })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Left Margin</span>
          <DimensionInput
            value={design.page?.left_margin || "0.5in"}
            onChange={(val) => updateDeep("page", { left_margin: val })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Right Margin</span>
          <DimensionInput
            value={design.page?.right_margin || "0.5in"}
            onChange={(val) => updateDeep("page", { right_margin: val })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Show Footer</span>
          <ToggleSwitch
            checked={Boolean(design.page?.show_footer ?? false)}
            onChange={(v) => updateDeep("page", { show_footer: v })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Show Top Note</span>
          <ToggleSwitch
            checked={Boolean(design.page?.show_top_note ?? false)}
            onChange={(v) => updateDeep("page", { show_top_note: v })}
          />
        </div>
      </div>

      {/* 3. COLORS Section */}
      <div>
        <div style={sectionTitleStyle}>COLORS</div>
        <ColorPickerField
          label="Body"
          value={design.colors?.body || "rgb(0, 0, 0)"}
          onChange={(v) => updateDeep("colors", { body: v })}
        />
        <ColorPickerField
          label="Name"
          value={design.colors?.name || "rgb(0, 0, 0)"}
          onChange={(v) => updateDeep("colors", { name: v })}
        />
        <ColorPickerField
          label="Headline"
          value={design.colors?.headline || "rgb(0, 0, 0)"}
          onChange={(v) => updateDeep("colors", { headline: v })}
        />
        <ColorPickerField
          label="Connections"
          value={design.colors?.connections || "rgb(0, 0, 0)"}
          onChange={(v) => updateDeep("colors", { connections: v })}
        />
        <ColorPickerField
          label="Section Titles"
          value={design.colors?.section_titles || "rgb(0, 0, 0)"}
          onChange={(v) => updateDeep("colors", { section_titles: v })}
        />
        <ColorPickerField
          label="Links"
          value={design.colors?.links || "rgb(0, 0, 0)"}
          onChange={(v) => updateDeep("colors", { links: v })}
        />
        <ColorPickerField
          label="Footer"
          value={design.colors?.footer || "rgb(128, 128, 128)"}
          onChange={(v) => updateDeep("colors", { footer: v })}
        />
        <ColorPickerField
          label="Top Note"
          value={design.colors?.top_note || "rgb(128, 128, 128)"}
          onChange={(v) => updateDeep("colors", { top_note: v })}
        />
      </div>

      {/* 4. TYPOGRAPHY Section */}
      <div>
        <div style={sectionTitleStyle}>TYPOGRAPHY</div>
        <div style={rowStyle}>
          <span style={labelStyle}>Line Spacing</span>
          <DimensionInput
            value={typo.line_spacing || "0.6em"}
            onChange={(v) => updateTypography({ line_spacing: v })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Alignment</span>
          <div style={{ display: "flex", gap: "4px" }}>
            {[
              { id: "left", icon: <AlignLeft size={14} />, label: "Left" },
              { id: "justified", icon: <AlignJustify size={14} />, label: "Justify" },
              { id: "justified-with-no-hyphenation", label: "no-hyphenation" },
            ].map((align) => {
              const currentAlign = typo.alignment || "justified";
              const isSelected = currentAlign === align.id;
              return (
                <button
                  key={align.id}
                  type="button"
                  onClick={() => updateTypography({ alignment: align.id })}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "4px",
                    border: "none",
                    background: isSelected ? "var(--accent-subtle, #f3e8ff)" : "transparent",
                    color: isSelected ? "var(--accent, #7c3aed)" : "var(--text-secondary)",
                    cursor: "pointer",
                    fontSize: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  {align.icon}
                  {align.label}
                </button>
              );
            })}
          </div>
        </div>

        <div style={rowStyle}>
          <span style={labelStyle}>Date/Location Alignment</span>
          <div style={{ display: "flex", gap: "4px" }}>
            {["left", "center", "right"].map((pos) => {
              const currentPos = typo.date_and_location_column_alignment || "right";
              const isSelected = currentPos === pos;
              return (
                <button
                  key={pos}
                  type="button"
                  onClick={() => updateTypography({ date_and_location_column_alignment: pos })}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "4px",
                    border: "none",
                    background: isSelected ? "var(--accent-subtle, #f3e8ff)" : "transparent",
                    color: isSelected ? "var(--accent, #7c3aed)" : "var(--text-secondary)",
                    cursor: "pointer",
                    fontSize: "12px",
                  }}
                >
                  {pos === "left" && <AlignLeft size={14} />}
                  {pos === "center" && "≡"}
                  {pos === "right" && <AlignJustify size={14} />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. FONT FAMILY */}
      <div>
        <div style={sectionTitleStyle}>FONT FAMILY</div>
        {renderFontCycle("Body", typo.font_family?.body || "Roboto", (v) =>
          updateTypographySub("font_family", { body: v })
        )}
        {renderFontCycle("Name", typo.font_family?.name || "Roboto", (v) =>
          updateTypographySub("font_family", { name: v })
        )}
        {renderFontCycle("Headline", typo.font_family?.headline || "Roboto", (v) =>
          updateTypographySub("font_family", { headline: v })
        )}
        {renderFontCycle("Connections", typo.font_family?.connections || "Roboto", (v) =>
          updateTypographySub("font_family", { connections: v })
        )}
        {renderFontCycle("Section Titles", typo.font_family?.section_titles || "Roboto", (v) =>
          updateTypographySub("font_family", { section_titles: v })
        )}
      </div>

      {/* 6. FONT SIZE */}
      <div>
        <div style={sectionTitleStyle}>FONT SIZE</div>
        <div style={rowStyle}>
          <span style={labelStyle}>Body</span>
          <DimensionInput
            value={typo.font_size?.body || "10pt"}
            onChange={(v) => updateTypographySub("font_size", { body: v })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Name</span>
          <DimensionInput
            value={typo.font_size?.name || "14pt"}
            onChange={(v) => updateTypographySub("font_size", { name: v })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Headline</span>
          <DimensionInput
            value={typo.font_size?.headline || "10pt"}
            onChange={(v) => updateTypographySub("font_size", { headline: v })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Connections</span>
          <DimensionInput
            value={typo.font_size?.connections || "10pt"}
            onChange={(v) => updateTypographySub("font_size", { connections: v })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Section Titles</span>
          <DimensionInput
            value={typo.font_size?.section_titles || "1.2em"}
            onChange={(v) => updateTypographySub("font_size", { section_titles: v })}
          />
        </div>
      </div>

      {/* 7. SMALL CAPS & BOLD (Nested under typography) */}
      <div>
        <div style={sectionTitleStyle}>SMALL CAPS</div>
        {(["name", "headline", "connections", "section_titles"] as const).map((field) => (
          <div key={field} style={rowStyle}>
            <span style={labelStyle}>{field.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}</span>
            <ToggleSwitch
              checked={Boolean(typo.small_caps?.[field] ?? false)}
              onChange={(v) => updateTypographySub("small_caps", { [field]: v })}
            />
          </div>
        ))}

        <div style={{ ...sectionTitleStyle, marginTop: "16px" }}>BOLD</div>
        {(["name", "headline", "connections", "section_titles"] as const).map((field) => (
          <div key={field} style={rowStyle}>
            <span style={labelStyle}>{field.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}</span>
            <ToggleSwitch
              checked={Boolean(typo.bold?.[field] ?? (field === "name" || field === "section_titles"))}
              onChange={(v) => updateTypographySub("bold", { [field]: v })}
            />
          </div>
        ))}
      </div>

      {/* 8. LINKS */}
      <div>
        <div style={sectionTitleStyle}>LINKS</div>
        <div style={rowStyle}>
          <span style={labelStyle}>Underline</span>
          <ToggleSwitch
            checked={Boolean(design.links?.underline ?? true)}
            onChange={(v) => updateDeep("links", { underline: v })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Show External Link Icon</span>
          <ToggleSwitch
            checked={Boolean(design.links?.show_external_link_icon ?? false)}
            onChange={(v) => updateDeep("links", { show_external_link_icon: v })}
          />
        </div>
      </div>

      {/* 9. HEADER & CONNECTIONS */}
      <div>
        <div style={sectionTitleStyle}>HEADER</div>
        <div style={rowStyle}>
          <span style={labelStyle}>Alignment</span>
          <div style={{ display: "flex", gap: "4px" }}>
            {["left", "center", "right"].map((align) => {
              const currentAlign = design.header?.alignment || "center";
              const isSelected = currentAlign === align;
              return (
                <button
                  key={align}
                  type="button"
                  onClick={() => updateDeep("header", { alignment: align })}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "4px",
                    border: "none",
                    background: isSelected ? "var(--accent-subtle, #f3e8ff)" : "transparent",
                    color: isSelected ? "var(--accent, #7c3aed)" : "var(--text-secondary)",
                    cursor: "pointer",
                    fontSize: "12px",
                  }}
                >
                  {align === "left" && <AlignLeft size={14} />}
                  {align === "center" && "≡"}
                  {align === "right" && <AlignJustify size={14} />}
                </button>
              );
            })}
          </div>
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Photo Width</span>
          <DimensionInput
            value={design.header?.photo_width || "3.5cm"}
            onChange={(v) => updateDeep("header", { photo_width: v })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Photo Position</span>
          <div style={{ display: "flex", gap: "4px" }}>
            {["left", "right"].map((pos) => {
              const isSelected = (design.header?.photo_position || "left") === pos;
              return (
                <button
                  key={pos}
                  type="button"
                  onClick={() => updateDeep("header", { photo_position: pos })}
                  style={{
                    padding: "4px 10px",
                    borderRadius: "4px",
                    border: "none",
                    background: isSelected ? "var(--accent-subtle, #f3e8ff)" : "transparent",
                    color: isSelected ? "var(--accent, #7c3aed)" : "var(--text-secondary)",
                    cursor: "pointer",
                    fontSize: "12px",
                    fontWeight: isSelected ? 600 : 400,
                  }}
                >
                  {pos.charAt(0).toUpperCase() + pos.slice(1)}
                </button>
              );
            })}
          </div>
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Photo Space Left</span>
          <DimensionInput
            value={design.header?.photo_space_left || "0.4cm"}
            onChange={(v) => updateDeep("header", { photo_space_left: v })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Photo Space Right</span>
          <DimensionInput
            value={design.header?.photo_space_right || "0.4cm"}
            onChange={(v) => updateDeep("header", { photo_space_right: v })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Space Below Name</span>
          <DimensionInput
            value={design.header?.space_below_name || "0.25cm"}
            onChange={(v) => updateDeep("header", { space_below_name: v })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Space Below Headline</span>
          <DimensionInput
            value={design.header?.space_below_headline || "0.3cm"}
            onChange={(v) => updateDeep("header", { space_below_headline: v })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Space Below Connections</span>
          <DimensionInput
            value={design.header?.space_below_connections || "0.5cm"}
            onChange={(v) => updateDeep("header", { space_below_connections: v })}
          />
        </div>

        <div style={{ ...sectionTitleStyle, marginTop: "16px" }}>HEADER CONNECTIONS</div>
        <div style={rowStyle}>
          <span style={labelStyle}>Phone Number Format</span>
          <div style={{ display: "flex", gap: "4px" }}>
            {[
              { id: "national", label: "National" },
              { id: "international", label: "International" },
              { id: "e164", label: "E.164" },
            ].map(({ id, label }) => {
              const currentFmt = design.header?.connections?.phone_number_format || "national";
              const isSelected = currentFmt === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateDeep("header", { connections: { ...(design.header?.connections || {}), phone_number_format: id } })}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "4px",
                    border: "none",
                    background: isSelected ? "var(--accent-subtle, #f3e8ff)" : "transparent",
                    color: isSelected ? "var(--accent, #7c3aed)" : "var(--text-secondary)",
                    cursor: "pointer",
                    fontSize: "12px",
                    fontWeight: isSelected ? 600 : 400,
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Hyperlink</span>
          <ToggleSwitch
            checked={Boolean(design.header?.connections?.hyperlink ?? true)}
            onChange={(v) => updateDeep("header", { connections: { ...(design.header?.connections || {}), hyperlink: v } })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Show Icons</span>
          <ToggleSwitch
            checked={Boolean(design.header?.connections?.show_icons ?? true)}
            onChange={(v) => updateDeep("header", { connections: { ...(design.header?.connections || {}), show_icons: v } })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Display URLs Instead of Usernames</span>
          <ToggleSwitch
            checked={Boolean(design.header?.connections?.display_urls_instead_of_usernames ?? false)}
            onChange={(v) => updateDeep("header", { connections: { ...(design.header?.connections || {}), display_urls_instead_of_usernames: v } })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Separator</span>
          <input
            style={{ width: "40px", textAlign: "center", border: "1px solid var(--border-color)", borderRadius: "4px", background: "transparent", color: "var(--text-primary)", padding: "2px" }}
            value={design.header?.connections?.separator ?? "|"}
            onChange={(e) => updateDeep("header", { connections: { ...(design.header?.connections || {}), separator: e.target.value } })}
          />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Space Between Connections</span>
          <DimensionInput
            value={design.header?.connections?.space_between_connections || "0.5cm"}
            onChange={(v) => updateDeep("header", { connections: { ...(design.header?.connections || {}), space_between_connections: v } })}
          />
        </div>
      </div>

      {/* 10. ADVANCED STYLING ACCORDION */}
      <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "16px" }}>
        <button
          type="button"
          onClick={() => setAdvancedOpen(!advancedOpen)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            background: "none",
            border: "none",
            color: "var(--text-primary)",
            fontWeight: 600,
            fontSize: "14px",
            cursor: "pointer",
            padding: "8px 0",
          }}
        >
          <span>Advanced Styling</span>
          {advancedOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {advancedOpen && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px", marginTop: "16px" }}>
            {/* Section Titles */}
            <div>
              <div style={sectionTitleStyle}>SECTION TITLES</div>
              <div style={rowStyle}>
                <span style={labelStyle}>Style</span>
                <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                  {SECTION_TITLE_STYLES.map((st) => {
                    const isSelected = (design.section_titles?.type || "with_partial_line") === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => updateDeep("section_titles", { type: st.id })}
                        style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          border: isSelected ? "1px solid var(--accent, #7c3aed)" : "1px solid var(--border-color)",
                          background: isSelected ? "var(--accent-subtle, #f3e8ff)" : "transparent",
                          color: isSelected ? "var(--accent, #7c3aed)" : "var(--text-primary)",
                          fontSize: "12px",
                          cursor: "pointer",
                        }}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div style={rowStyle}>
                <span style={labelStyle}>Line Thickness</span>
                <DimensionInput
                  value={design.section_titles?.line_thickness || "0.5pt"}
                  onChange={(v) => updateDeep("section_titles", { line_thickness: v })}
                />
              </div>
              <div style={rowStyle}>
                <span style={labelStyle}>Space Above</span>
                <DimensionInput
                  value={design.section_titles?.space_above || "0.5cm"}
                  onChange={(v) => updateDeep("section_titles", { space_above: v })}
                />
              </div>
              <div style={rowStyle}>
                <span style={labelStyle}>Space Below</span>
                <DimensionInput
                  value={design.section_titles?.space_below || "0.2cm"}
                  onChange={(v) => updateDeep("section_titles", { space_below: v })}
                />
              </div>
            </div>

            {/* Sections & Entries */}
            <div>
              <div style={sectionTitleStyle}>SECTIONS & ENTRIES</div>
              <div style={rowStyle}>
                <span style={labelStyle}>Allow Page Break</span>
                <ToggleSwitch
                  checked={Boolean(design.entries?.allow_page_break ?? true)}
                  onChange={(v) => updateDeep("entries", { allow_page_break: v })}
                />
              </div>
              <div style={rowStyle}>
                <span style={labelStyle}>Space Between Columns</span>
                <DimensionInput
                  value={design.entries?.space_between_columns || "0.1cm"}
                  onChange={(v) => updateDeep("entries", { space_between_columns: v })}
                />
              </div>
              <div style={rowStyle}>
                <span style={labelStyle}>Bullet Glyph</span>
                <div style={{ display: "flex", gap: "6px" }}>
                  {BULLET_OPTIONS.map((b) => {
                    const isSelected = (design.entries?.highlights?.bullet || "•") === b.glyph;
                    return (
                      <button
                        key={b.glyph}
                        type="button"
                        onClick={() => updateDeep("entries", { highlights: { ...(design.entries?.highlights || {}), bullet: b.glyph } })}
                        style={{
                          width: "28px",
                          height: "28px",
                          borderRadius: "4px",
                          border: isSelected ? "1px solid var(--accent, #7c3aed)" : "1px solid var(--border-color)",
                          background: isSelected ? "var(--accent-subtle, #f3e8ff)" : "transparent",
                          color: isSelected ? "var(--accent, #7c3aed)" : "var(--text-primary)",
                          cursor: "pointer",
                          fontSize: "14px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {b.glyph}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div style={rowStyle}>
                <span style={labelStyle}>Space Between Bullet & Text</span>
                <DimensionInput
                  value={design.entries?.highlights?.space_between_bullet_and_text || "0.3em"}
                  onChange={(v) => updateDeep("entries", { highlights: { ...(design.entries?.highlights || {}), space_between_bullet_and_text: v } })}
                />
              </div>
            </div>

            {/* Templates */}
            <div>
              <div style={sectionTitleStyle}>TEMPLATES</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div>
                  <span style={labelStyle}>Footer</span>
                  <input
                    style={fullInputStyle}
                    value={design.templates?.footer || "*NAME -- PAGE_NUMBER/TOTAL_PAGES*"}
                    onChange={(e) => updateDeep("templates", { footer: e.target.value })}
                  />
                  <span style={subHintStyle}>Placeholders: NAME, PAGE_NUMBER, TOTAL_PAGES, CURRENT_DATE</span>
                </div>
                <div>
                  <span style={labelStyle}>Top Note</span>
                  <input
                    style={fullInputStyle}
                    value={design.templates?.top_note || "*LAST_UPDATED CURRENT_DATE*"}
                    onChange={(e) => updateDeep("templates", { top_note: e.target.value })}
                  />
                  <span style={subHintStyle}>Placeholders: LAST_UPDATED, CURRENT_DATE</span>
                </div>
                <div>
                  <span style={labelStyle}>Single Date</span>
                  <input
                    style={fullInputStyle}
                    value={design.templates?.single_date || "MONTH_ABBREVIATION YEAR"}
                    onChange={(e) => updateDeep("templates", { single_date: e.target.value })}
                  />
                  <span style={subHintStyle}>Placeholders: MONTH_NAME, MONTH_ABBREVIATION, YEAR</span>
                </div>
                <div>
                  <span style={labelStyle}>Date Range</span>
                  <input
                    style={fullInputStyle}
                    value={design.templates?.date_range || "START_DATE – END_DATE"}
                    onChange={(e) => updateDeep("templates", { date_range: e.target.value })}
                  />
                  <span style={subHintStyle}>Placeholders: START_DATE, END_DATE</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const rowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "8px 0",
  borderBottom: "1px solid var(--border-color)",
};

const labelStyle: React.CSSProperties = {
  fontSize: "13px",
  color: "var(--text-secondary)",
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.05em",
  color: "var(--text-secondary)",
  textTransform: "uppercase",
  marginBottom: "4px",
  marginTop: "12px",
};

const navArrowBtn: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "var(--text-secondary)",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  padding: "2px",
};

const fullInputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  backgroundColor: "var(--bg-card)",
  border: "1px solid var(--border-color)",
  borderRadius: "4px",
  padding: "6px 8px",
  color: "var(--text-primary)",
  fontSize: "12px",
  fontFamily: "monospace",
  outline: "none",
  marginTop: "4px",
};

const subHintStyle: React.CSSProperties = {
  fontSize: "11px",
  color: "var(--text-secondary)",
  display: "block",
  marginTop: "2px",
};
