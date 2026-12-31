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
  const errorId = useId();
  const hex = rgbToHex(value);
  const [lastExternalHex, setLastExternalHex] = useState<string>(hex);
  const [draft, setDraft] = useState<string | null>(null);
  const draftNormalized =
    draft !== null && HEX_PATTERN.test(draft.trim()) ? rgbToHex(draft.trim()) : null;
  if (hex !== lastExternalHex) {
    setLastExternalHex(hex);
    if (draftNormalized !== hex) {
      setDraft(null);
    }
  }
  const currentValue = draft ?? hex;
  const isValidHex = HEX_PATTERN.test(currentValue.trim());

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
    if (isValidHex) setDraft(null);
  };

  return (
    <div className="border-b border-border py-2 last:border-b-0">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={textInputId} className="text-[13px] font-normal text-muted-foreground">
          {label}
        </Label>
        <div className="flex shrink-0 items-center gap-2">
          <div className="relative flex items-center">
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              onClick={() => inputRef.current?.click()}
              title={`Pick color (${value})`}
              aria-label={`Pick ${label} color, current ${value}`}
              className="size-9 cursor-pointer rounded-full border-border p-0 ring-1 ring-inset ring-black/10 lg:size-6 dark:ring-white/15"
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
            value={currentValue}
            onChange={handleTextChange}
            onBlur={handleTextBlur}
            title={value}
            spellCheck={false}
            aria-invalid={!isValidHex}
            aria-describedby={!isValidHex ? errorId : undefined}
            className="h-9 w-[86px] px-2 text-right font-mono text-xs tabular-nums lg:h-7 lg:w-[82px]"
          />
        </div>
      </div>
      {!isValidHex && (
        <p id={errorId} role="alert" className="mt-1 text-right text-xs text-destructive">
          Enter a hex color like #2563eb.
        </p>
      )}
    </div>
  );
};
