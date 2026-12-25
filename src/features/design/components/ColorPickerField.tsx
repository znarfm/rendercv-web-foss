import React, { useId, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { rgbToHex, hexToRgb } from "@/features/design/utils/designFormatters";

interface ColorPickerFieldProps {
  label: string;
  value?: string;
  onChange: (val: string) => void;
}

const HEX_PATTERN = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const ColorPickerField: React.FC<ColorPickerFieldProps> = ({
  label,
  value = "rgb(0, 0, 0)",
  onChange,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const textInputId = useId();
  const hex = rgbToHex(value);
  const [draft, setDraft] = useState<string | null>(null);

  const handlePickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDraft(null);
    onChange(hexToRgb(e.target.value));
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setDraft(next);
    if (HEX_PATTERN.test(next.trim())) {
      onChange(hexToRgb(next.trim()));
    }
  };

  const handleTextBlur = () => {
    setDraft(null);
  };

  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-border last:border-b-0">
      <Label htmlFor={textInputId} className="text-[13px] font-normal text-muted-foreground">
        {label}
      </Label>
      <div className="flex items-center gap-2 shrink-0">
        <div className="relative flex items-center">
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            onClick={() => inputRef.current?.click()}
            title={`Pick color (${value})`}
            aria-label={`Pick ${label} color, current ${value}`}
            className="size-7 rounded-full border-border p-0 shadow-xs cursor-pointer pointer-coarse:size-9 sm:size-6"
            style={{ backgroundColor: hex }}
          />
          <input
            ref={inputRef}
            type="color"
            value={hex}
            onChange={handlePickerChange}
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
          />
        </div>
        <Input
          id={textInputId}
          type="text"
          value={draft ?? hex}
          onChange={handleTextChange}
          onBlur={handleTextBlur}
          title={value}
          spellCheck={false}
          className="h-7 w-[82px] px-2 text-right font-mono text-xs tabular-nums pointer-coarse:h-9"
        />
      </div>
    </div>
  );
};
