import React from "react";
import { Label } from "@/components/ui/label";
import { DimensionInput } from "./DimensionInput";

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
