import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { FONT_OPTIONS } from "@/config/options";
import { getPreviewFontFamily } from "@/config/fonts";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SettingRow } from "./DesignPrimitives";

interface FontSelectRowProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export const FontSelectRow: React.FC<FontSelectRowProps> = ({ label, value, onChange }) => {
  const foundIdx = FONT_OPTIONS.findIndex((f) => f.value === value);
  const idx = foundIdx >= 0 ? foundIdx : 0;
  const activeFont = value || FONT_OPTIONS[0]?.value || "Source Sans 3";
  const hasCustomFont = Boolean(activeFont && foundIdx === -1);

  return (
    <SettingRow label={label}>
      <ButtonGroup aria-label={`${label} font selector`} className="shrink-0">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="size-9 bg-secondary/40 lg:size-7"
          aria-label={`Previous ${label} font`}
          onClick={() => {
            const prev = (idx - 1 + FONT_OPTIONS.length) % FONT_OPTIONS.length;
            onChange(FONT_OPTIONS[prev].value);
          }}
        >
          <ChevronLeft className="size-3.5" />
        </Button>
        <Select
          value={activeFont}
          onValueChange={(next) => {
            if (next) onChange(next);
          }}
        >
          <SelectTrigger
            size="sm"
            aria-label={`${label} font family`}
            className="w-[140px] bg-secondary/40 text-xs @sm:w-[155px]"
          >
            <SelectValue>
              <span style={{ fontFamily: getPreviewFontFamily(activeFont) }}>{activeFont}</span>
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="end" alignItemWithTrigger={false} className="min-w-[230px]">
            {hasCustomFont && (
              <SelectItem key={activeFont} value={activeFont} className="text-xs">
                <span className="flex items-baseline gap-1.5">
                  <span>{activeFont}</span>
                  <span className="font-sans text-[11px] text-muted-foreground">(custom)</span>
                </span>
              </SelectItem>
            )}
            {FONT_OPTIONS.map((font) => {
              const suffix = font.label.startsWith(font.value)
                ? font.label.slice(font.value.length).trim()
                : "";
              return (
                <SelectItem key={font.value} value={font.value} className="text-xs">
                  <span className="flex items-baseline gap-1.5">
                    <span style={{ fontFamily: getPreviewFontFamily(font.value) }}>
                      {font.value}
                    </span>
                    {suffix ? (
                      <span className="font-sans text-[11px] text-muted-foreground">{suffix}</span>
                    ) : null}
                  </span>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="size-9 bg-secondary/40 lg:size-7"
          aria-label={`Next ${label} font`}
          onClick={() => {
            const next = (idx + 1) % FONT_OPTIONS.length;
            onChange(FONT_OPTIONS[next].value);
          }}
        >
          <ChevronRight className="size-3.5" />
        </Button>
      </ButtonGroup>
    </SettingRow>
  );
};
