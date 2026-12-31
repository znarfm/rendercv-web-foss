export const BULLET_OPTIONS = [
  { glyph: "●", label: "Large Bullet" },
  { glyph: "•", label: "Bullet" },
  { glyph: "◦", label: "Hollow Bullet" },
  { glyph: "-", label: "Dash" },
  { glyph: "◆", label: "Diamond" },
  { glyph: "★", label: "Star" },
  { glyph: "■", label: "Square" },
  { glyph: "—", label: "Em Dash" },
  { glyph: "○", label: "Circle" },
] as const;

export const SECTION_TITLE_STYLES = [
  {
    id: "with_partial_line",
    label: "Partial underline",
    glyph: "T —",
    description: "Section title with a short underline",
  },
  {
    id: "with_full_line",
    label: "Full underline",
    glyph: "T ___",
    description: "Section title with a full-width underline",
  },
  {
    id: "without_line",
    label: "No line",
    glyph: "T",
    description: "Section title without a rule",
  },
  {
    id: "centered_with_partial_line",
    label: "Centered, partial line",
    glyph: "— T —",
    description: "Centered title with partial side lines",
  },
  {
    id: "centered_with_centered_partial_line",
    label: "Centered, short line",
    glyph: "— T",
    description: "Centered title with centered short line",
  },
  {
    id: "centered_with_full_line",
    label: "Centered, full line",
    glyph: "___ T ___",
    description: "Centered title with full side lines",
  },
  {
    id: "centered_without_line",
    label: "Centered, no line",
    glyph: "Centered",
    description: "Centered title without a line",
  },
  {
    id: "moderncv",
    label: "ModernCV",
    glyph: "— T",
    description: "Accent bar aligned beside the section title",
  },
] as const;

export const TYPOGRAPHY_TOGGLE_FIELDS = [
  "name",
  "headline",
  "connections",
  "section_titles",
] as const;

export function formatFieldLabel(field: string): string {
  return field.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
