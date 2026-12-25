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
  { id: "with_partial_line", label: "T —", description: "Partial underline" },
  { id: "with_full_line", label: "T ___", description: "Full underline" },
  { id: "without_line", label: "T", description: "No line" },
  { id: "centered_with_partial_line", label: "— T —", description: "Centered with partial line" },
  {
    id: "centered_with_centered_partial_line",
    label: "Centered —",
    description: "Centered with centered partial line",
  },
  { id: "centered_with_full_line", label: "___ T ___", description: "Centered with full line" },
  { id: "centered_without_line", label: "Centered", description: "Centered without line" },
] as const;

export const TYPOGRAPHY_TOGGLE_FIELDS = [
  "name",
  "headline",
  "connections",
  "section_titles",
] as const;

export function formatFieldLabel(field: string): string {
  return field.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
