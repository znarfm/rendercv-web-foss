import React, { useState, Suspense, lazy } from "react";

const Editor = lazy(() => import("@monaco-editor/react"));
import type {
  RenderCVFormModel,
  RenderCVSocial,
  RenderCVExperience,
  RenderCVEducation,
  EditorTab,
} from "../utils/yamlAdapter";
import { getTabYaml, updateModelFromTabYaml } from "../utils/yamlAdapter";
import { SOCIAL_PLATFORM_OPTIONS, LANGUAGE_OPTIONS, MONTH_NAMES } from "../config/options";
import { Plus, Trash2, X } from "lucide-react";
import { DesignEditor } from "./design/DesignEditor";

interface VisualEditorProps {
  model: RenderCVFormModel;
  activeTab: EditorTab;
  onTabChange: (tab: EditorTab) => void;
  viewMode: "form" | "yaml";
  effectiveTheme: "light" | "dark";
  onChange: (updated: RenderCVFormModel) => void;
  onTabYamlError?: (err: string | null) => void;
}

function parseHighlights(value: string): string[] {
  return value.split("\n").filter((l) => l.trim() !== "");
}

export const VisualEditor: React.FC<VisualEditorProps> = ({
  model,
  activeTab,
  onTabChange,
  viewMode,
  effectiveTheme,
  onChange,
  onTabYamlError,
}) => {
  const [yamlDraft, setYamlDraft] = useState<{ key: string; value: string } | null>(null);
  const [newKeyword, setNewKeyword] = useState<string>("");

  const draftKey = `${activeTab}:${viewMode}`;
  const tabYaml = yamlDraft?.key === draftKey ? yamlDraft.value : getTabYaml(model, activeTab);

  const handleTabYamlChange = (value?: string) => {
    const val = value ?? "";
    setYamlDraft({ key: draftKey, value: val });
    const { model: nextModel, error } = updateModelFromTabYaml(model, activeTab, val);
    if (error) {
      onTabYamlError?.(error);
    } else if (nextModel) {
      onTabYamlError?.(null);
      onChange(nextModel);
    }
  };

  const updateLocale = (fields: Record<string, unknown>) => {
    onChange({
      ...model,
      locale: {
        ...model.locale,
        ...fields,
      },
    });
  };

  const updateSettings = (fields: Record<string, unknown>) => {
    onChange({
      ...model,
      settings: {
        ...model.settings,
        ...fields,
      },
    });
  };

  const updateCv = (fields: Partial<RenderCVFormModel["cv"]>) => {
    onChange({
      ...model,
      cv: {
        ...model.cv,
        ...fields,
      },
    });
  };

  const handleAddKeyword = () => {
    const kw = newKeyword.trim();
    if (!kw) return;
    const current = ((model.settings as any)?.bold_keywords as string[]) || [];
    if (!current.includes(kw)) {
      updateSettings({ bold_keywords: [...current, kw] });
    }
    setNewKeyword("");
  };

  // Social
  const handleAddSocial = () => {
    const list = [...(model.cv.social_networks || []), { network: "GitHub", username: "" }];
    updateCv({ social_networks: list });
  };

  const handleUpdateSocial = (index: number, updated: Partial<RenderCVSocial>) => {
    const list = [...(model.cv.social_networks || [])];
    list[index] = { ...list[index], ...updated };
    updateCv({ social_networks: list });
  };

  const handleRemoveSocial = (index: number) => {
    const list = (model.cv.social_networks || []).filter((_, i) => i !== index);
    updateCv({ social_networks: list });
  };

  // Experience
  const experiences = (model.cv.sections?.experience || []) as RenderCVExperience[];
  const handleAddExperience = () => {
    const next = [
      ...experiences,
      {
        company: "Company Name",
        position: "Role Title",
        date: "2024 - Present",
        highlights: ["Key achievement"],
      },
    ];
    updateCv({
      sections: {
        ...model.cv.sections,
        experience: next,
      },
    });
  };

  const handleUpdateExperience = (index: number, updated: Partial<RenderCVExperience>) => {
    const next = [...experiences];
    next[index] = { ...next[index], ...updated };
    updateCv({
      sections: {
        ...model.cv.sections,
        experience: next,
      },
    });
  };

  const handleRemoveExperience = (index: number) => {
    const next = experiences.filter((_, i) => i !== index);
    updateCv({
      sections: {
        ...model.cv.sections,
        experience: next,
      },
    });
  };

  // Education
  const educations = (model.cv.sections?.education || []) as RenderCVEducation[];
  const handleAddEducation = () => {
    const next = [
      ...educations,
      {
        institution: "University Name",
        degree: "Degree Title",
        date: "2020 - 2024",
        highlights: [],
      },
    ];
    updateCv({
      sections: {
        ...model.cv.sections,
        education: next,
      },
    });
  };

  const handleUpdateEducation = (index: number, updated: Partial<RenderCVEducation>) => {
    const next = [...educations];
    next[index] = { ...next[index], ...updated };
    updateCv({
      sections: {
        ...model.cv.sections,
        education: next,
      },
    });
  };

  const handleRemoveEducation = (index: number) => {
    const next = educations.filter((_, i) => i !== index);
    updateCv({
      sections: {
        ...model.cv.sections,
        education: next,
      },
    });
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        backgroundColor: "var(--bg-card)",
      }}
    >
      {/* Sub Tabs Pill Navigation (CV | Design | Locale | Settings) */}
      <div
        style={{
          display: "flex",
          gap: "6px",
          padding: "12px 20px",
          borderBottom: "1px solid var(--border-color)",
          background: "var(--bg-page)",
        }}
      >
        {(["CV", "Design", "Locale", "Settings"] as const).map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => onTabChange(tab)}
              style={{
                padding: "6px 16px",
                borderRadius: "20px",
                background: isActive ? "var(--bg-input)" : "transparent",
                border: "1px solid",
                borderColor: isActive ? "var(--border-color)" : "transparent",
                color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
                fontWeight: isActive ? 600 : 500,
                fontSize: "13px",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {viewMode === "yaml" ? (
        <div style={{ flex: 1, position: "relative" }}>
          <Suspense
            fallback={
              <div style={{ padding: "20px", color: "var(--text-secondary)", fontSize: "13px" }}>
                Loading YAML editor...
              </div>
            }
          >
            <Editor
              height="100%"
              defaultLanguage="yaml"
              theme={effectiveTheme === "dark" ? "vs-dark" : "light"}
              value={tabYaml}
              onChange={handleTabYamlChange}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                wordWrap: "on",
                scrollBeyondLastLine: false,
                tabSize: 2,
              }}
            />
          </Suspense>
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 32px" }}>
          {activeTab === "CV" && (
            <div
              style={{
                maxWidth: "640px",
                margin: "0 auto",
                display: "flex",
                flexDirection: "column",
                gap: "24px",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>
                  Personal Information
                </div>
                <Field
                  label="Name"
                  value={model.cv.name || ""}
                  onChange={(v) => updateCv({ name: v })}
                  placeholder="e.g. Meinard Francisco"
                />
                <Field
                  label="Headline"
                  value={model.cv.headline || ""}
                  onChange={(v) => updateCv({ headline: v })}
                  placeholder="e.g. Software Engineer"
                />
                <Field
                  label="Location"
                  value={model.cv.location || ""}
                  onChange={(v) => updateCv({ location: v })}
                  placeholder="e.g. Antipolo, Philippines"
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <Field
                    label="Email"
                    value={model.cv.email || ""}
                    onChange={(v) => updateCv({ email: v })}
                    placeholder="email@example.com"
                  />
                  <Field
                    label="Phone"
                    value={model.cv.phone || ""}
                    onChange={(v) => updateCv({ phone: v })}
                    placeholder="+1 555 123 4567"
                  />
                </div>
                <Field
                  label="Website"
                  value={model.cv.website || ""}
                  onChange={(v) => updateCv({ website: v })}
                  placeholder="https://..."
                />
              </div>

              {/* Social */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  borderTop: "1px solid var(--border-color)",
                  paddingTop: "16px",
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                >
                  <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" }}>
                    Social Networks
                  </span>
                  <button
                    onClick={handleAddSocial}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      background: "none",
                      border: "none",
                      color: "var(--accent)",
                      cursor: "pointer",
                      fontSize: "12px",
                    }}
                  >
                    <Plus size={14} /> Add
                  </button>
                </div>
                {(model.cv.social_networks || []).map((sn, idx) => (
                  <div key={idx} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <select
                      style={{ ...inputStyle, width: "160px" }}
                      value={sn.network}
                      onChange={(e) => handleUpdateSocial(idx, { network: e.target.value })}
                    >
                      {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <input
                      style={inputStyle}
                      value={sn.username}
                      placeholder="Username / Handle"
                      onChange={(e) => handleUpdateSocial(idx, { username: e.target.value })}
                    />
                    <button onClick={() => handleRemoveSocial(idx)} style={iconBtnStyle}>
                      <Trash2 size={14} color="#f87171" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Experience */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  borderTop: "1px solid var(--border-color)",
                  paddingTop: "16px",
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                >
                  <span style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>
                    Experience
                  </span>
                  <button
                    onClick={handleAddExperience}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      background: "none",
                      border: "none",
                      color: "var(--accent)",
                      cursor: "pointer",
                      fontSize: "12px",
                    }}
                  >
                    <Plus size={14} /> Add Entry
                  </button>
                </div>

                {experiences.map((exp, idx) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: "var(--bg-input)",
                      borderRadius: "6px",
                      padding: "14px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                      border: "1px solid var(--border-color)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "8px",
                          flex: 1,
                          marginRight: "8px",
                        }}
                      >
                        <input
                          style={inputStyle}
                          placeholder="Company"
                          value={exp.company}
                          onChange={(e) => handleUpdateExperience(idx, { company: e.target.value })}
                        />
                        <input
                          style={inputStyle}
                          placeholder="Position"
                          value={exp.position}
                          onChange={(e) =>
                            handleUpdateExperience(idx, { position: e.target.value })
                          }
                        />
                      </div>
                      <button onClick={() => handleRemoveExperience(idx)} style={iconBtnStyle}>
                        <Trash2 size={14} color="#f87171" />
                      </button>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <input
                        style={inputStyle}
                        placeholder="Date (e.g. 2024-01 to Present)"
                        value={exp.date || ""}
                        onChange={(e) => handleUpdateExperience(idx, { date: e.target.value })}
                      />
                      <input
                        style={inputStyle}
                        placeholder="Location (optional)"
                        value={exp.location || ""}
                        onChange={(e) => handleUpdateExperience(idx, { location: e.target.value })}
                      />
                    </div>
                    <textarea
                      style={{
                        ...inputStyle,
                        minHeight: "70px",
                        fontFamily: "inherit",
                        resize: "vertical",
                      }}
                      placeholder="Bullet points (one per line)"
                      value={(exp.highlights || []).join("\n")}
                      onChange={(e) =>
                        handleUpdateExperience(idx, {
                          highlights: parseHighlights(e.target.value),
                        })
                      }
                    />
                  </div>
                ))}
              </div>

              {/* Education */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  borderTop: "1px solid var(--border-color)",
                  paddingTop: "16px",
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                >
                  <span style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>
                    Education
                  </span>
                  <button
                    onClick={handleAddEducation}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      background: "none",
                      border: "none",
                      color: "var(--accent)",
                      cursor: "pointer",
                      fontSize: "12px",
                    }}
                  >
                    <Plus size={14} /> Add Entry
                  </button>
                </div>

                {educations.map((edu, idx) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: "var(--bg-input)",
                      borderRadius: "6px",
                      padding: "14px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                      border: "1px solid var(--border-color)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "8px",
                          flex: 1,
                          marginRight: "8px",
                        }}
                      >
                        <input
                          style={inputStyle}
                          placeholder="Institution"
                          value={edu.institution}
                          onChange={(e) =>
                            handleUpdateEducation(idx, { institution: e.target.value })
                          }
                        />
                        <input
                          style={inputStyle}
                          placeholder="Degree / Area"
                          value={edu.degree || edu.area || ""}
                          onChange={(e) => handleUpdateEducation(idx, { degree: e.target.value })}
                        />
                      </div>
                      <button onClick={() => handleRemoveEducation(idx)} style={iconBtnStyle}>
                        <Trash2 size={14} color="#f87171" />
                      </button>
                    </div>
                    <input
                      style={inputStyle}
                      placeholder="Date (e.g. 2020 - 2024)"
                      value={edu.date || ""}
                      onChange={(e) => handleUpdateEducation(idx, { date: e.target.value })}
                    />
                    <textarea
                      style={{
                        ...inputStyle,
                        minHeight: "50px",
                        fontFamily: "inherit",
                        resize: "vertical",
                      }}
                      placeholder="Highlights (one per line, optional)"
                      value={(edu.highlights || []).join("\n")}
                      onChange={(e) =>
                        handleUpdateEducation(idx, {
                          highlights: parseHighlights(e.target.value),
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "Design" && <DesignEditor model={model} onChange={onChange} />}

          {activeTab === "Locale" && (
            <div
              style={{
                maxWidth: "640px",
                margin: "0 auto",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              <div>
                <label
                  style={{
                    fontSize: "12px",
                    color: "var(--text-secondary)",
                    display: "block",
                    marginBottom: "6px",
                  }}
                >
                  Language
                </label>
                <select
                  style={{ ...inputStyle, width: "100%" }}
                  value={String((model.locale as any)?.language || "english")}
                  onChange={(e) => updateLocale({ language: e.target.value })}
                >
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <option key={lang.value} value={lang.value}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  borderTop: "1px solid var(--border-color)",
                  paddingTop: "16px",
                }}
              >
                <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" }}>
                  Terms
                </div>
                <Field
                  label="Last Updated"
                  value={String((model.locale as any)?.last_updated ?? "Last updated in")}
                  onChange={(v) => updateLocale({ last_updated: v })}
                />
                <Field
                  label="Present"
                  value={String((model.locale as any)?.present ?? "present")}
                  onChange={(v) => updateLocale({ present: v })}
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <Field
                    label="Month (singular)"
                    value={String((model.locale as any)?.month ?? "month")}
                    onChange={(v) => updateLocale({ month: v })}
                  />
                  <Field
                    label="Months (plural)"
                    value={String((model.locale as any)?.months ?? "months")}
                    onChange={(v) => updateLocale({ months: v })}
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <Field
                    label="Year (singular)"
                    value={String((model.locale as any)?.year ?? "year")}
                    onChange={(v) => updateLocale({ year: v })}
                  />
                  <Field
                    label="Years (plural)"
                    value={String((model.locale as any)?.years ?? "years")}
                    onChange={(v) => updateLocale({ years: v })}
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  borderTop: "1px solid var(--border-color)",
                  paddingTop: "16px",
                }}
              >
                <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" }}>
                  Phrases
                </div>
                <div>
                  <Field
                    label="Degree with Area"
                    value={String(
                      (model.locale as any)?.phrases?.degree_with_area ?? "DEGREE in AREA",
                    )}
                    onChange={(v) =>
                      updateLocale({
                        phrases: {
                          ...(model.locale as any)?.phrases,
                          degree_with_area: v,
                        },
                      })
                    }
                  />
                  <span
                    style={{
                      fontSize: "11px",
                      color: "var(--text-secondary)",
                      marginTop: "4px",
                      display: "block",
                    }}
                  >
                    Use DEGREE and AREA as placeholders
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  borderTop: "1px solid var(--border-color)",
                  paddingTop: "16px",
                }}
              >
                <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" }}>
                  Month Abbreviations
                </div>
                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}
                >
                  {MONTH_NAMES.map((month, idx) => {
                    const currentAbbrs = ((model.locale as any)
                      ?.month_abbreviations as string[]) || [
                      "Jan",
                      "Feb",
                      "Mar",
                      "Apr",
                      "May",
                      "June",
                      "July",
                      "Aug",
                      "Sept",
                      "Oct",
                      "Nov",
                      "Dec",
                    ];
                    return (
                      <div key={month}>
                        <label
                          style={{
                            fontSize: "11px",
                            color: "var(--text-secondary)",
                            display: "block",
                            marginBottom: "4px",
                          }}
                        >
                          {month}
                        </label>
                        <input
                          style={inputStyle}
                          value={currentAbbrs[idx] || ""}
                          onChange={(e) => {
                            const copy = [...currentAbbrs];
                            copy[idx] = e.target.value;
                            updateLocale({ month_abbreviations: copy });
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === "Settings" && (
            <div
              style={{
                maxWidth: "640px",
                margin: "0 auto",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>
                General Settings
              </div>
              <Field
                label="Current Date"
                value={String((model.settings as any)?.current_date ?? "today")}
                onChange={(v) => updateSettings({ current_date: v })}
                placeholder="today or YYYY-MM-DD"
              />
              <Field
                label="PDF Title"
                value={String((model.settings as any)?.pdf_title ?? "NAME - CV")}
                onChange={(v) => updateSettings({ pdf_title: v })}
                placeholder="NAME - CV"
              />

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  borderTop: "1px solid var(--border-color)",
                  paddingTop: "16px",
                }}
              >
                <label style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                  Bold Keywords
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    style={inputStyle}
                    placeholder="Add a keyword to bold in PDF"
                    value={newKeyword}
                    onChange={(e) => setNewKeyword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && newKeyword.trim()) {
                        e.preventDefault();
                        handleAddKeyword();
                      }
                    }}
                  />
                  <button
                    onClick={handleAddKeyword}
                    style={{
                      background: "var(--accent)",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "0 14px",
                      fontSize: "13px",
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    Add
                  </button>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "8px" }}>
                  {(((model.settings as any)?.bold_keywords as string[]) || []).map((kw, i) => (
                    <span
                      key={i}
                      style={{
                        background: "var(--bg-input)",
                        color: "var(--text-primary)",
                        border: "1px solid var(--border-color)",
                        fontSize: "12px",
                        padding: "3px 8px",
                        borderRadius: "4px",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      {kw}
                      <button
                        onClick={() => {
                          const current =
                            ((model.settings as any)?.bold_keywords as string[]) || [];
                          updateSettings({ bold_keywords: current.filter((_, idx) => idx !== i) });
                        }}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          padding: 0,
                          color: "var(--text-secondary)",
                        }}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const Field: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}> = ({ label, value, onChange, placeholder }) => (
  <div>
    <label
      style={{
        fontSize: "12px",
        color: "var(--text-secondary)",
        display: "block",
        marginBottom: "4px",
      }}
    >
      {label}
    </label>
    <input
      type="text"
      style={inputStyle}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  </div>
);

const inputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  backgroundColor: "var(--bg-card)",
  border: "1px solid var(--border-color)",
  borderRadius: "6px",
  padding: "8px 10px",
  color: "var(--text-primary)",
  fontSize: "13px",
  outline: "none",
};

const iconBtnStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  cursor: "pointer",
  padding: "4px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};
