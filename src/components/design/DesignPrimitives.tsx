import React from "react";
import { Label } from "@/components/ui/label";
import { DimensionInput } from "./DimensionInput";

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

interface SettingRowProps {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}

export const SettingRow: React.FC<SettingRowProps> = ({ label, htmlFor, children }) => (
  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border py-2 last:border-b-0">
    {htmlFor ? (
      <Label htmlFor={htmlFor} className="text-[13px] font-normal text-muted-foreground">
        {label}
      </Label>
    ) : (
      <span className="text-[13px] text-muted-foreground">{label}</span>
    )}
    {children}
  </div>
);

interface StackedDimensionProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
}

export const StackedDimension: React.FC<StackedDimensionProps> = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-2.5 py-1.5">
    <span className="truncate text-xs text-muted-foreground">{label}</span>
    <DimensionInput label={label} value={value} onChange={onChange} />
  </div>
);

export const SubSectionHeading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h4 className="mb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
    {children}
  </h4>
);
