import React, { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  parseDimension,
  formatDimension,
  VALID_UNITS,
} from "@/features/design/utils/designFormatters";

interface DimensionInputProps {
  value?: string;
  onChange: (val: string) => void;
  allowedUnits?: readonly string[];
  label?: string;
  min?: number;
}

const VALID_NUMBER_PATTERN = /^-?\d+(?:\.\d+)?$/;

export const DimensionInput: React.FC<DimensionInputProps> = ({
  value = "0 in",
  onChange,
  allowedUnits = VALID_UNITS,
  label = "Dimension",
  min,
}) => {
  const errorId = useId();
  const parsed = parseDimension(value);
  const [lastExternalValue, setLastExternalValue] = useState(parsed.value);
  const [draft, setDraft] = useState<string | null>(null);
  if (parsed.value !== lastExternalValue) {
    setLastExternalValue(parsed.value);
    setDraft(null);
  }
  const displayedValue = draft ?? parsed.value;
  const trimmedValue = displayedValue.trim();
  const matchesNumber = VALID_NUMBER_PATTERN.test(trimmedValue);
  const isBelowMin = min !== undefined && matchesNumber && Number(trimmedValue) < min;
  const isValid = matchesNumber && !isBelowMin;

  const handleValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const trimmed = raw.trim();
    const validNumber = VALID_NUMBER_PATTERN.test(trimmed);
    const belowMin = min !== undefined && validNumber && Number(trimmed) < min;
    if (validNumber && !belowMin) {
      setDraft(null);
      onChange(formatDimension(trimmed, parsed.unit));
    } else {
      setDraft(raw);
    }
  };

  const handleBlur = () => {
    if (isValid && draft !== null) {
      setDraft(null);
    }
  };

  const handleUnitChange = (unit: string | null) => {
    if (!unit) return;
    onChange(formatDimension(parsed.value, unit));
  };

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <ButtonGroup className="shrink-0">
        <Input
          type="number"
          step="0.01"
          min={min}
          value={displayedValue}
          onChange={handleValueChange}
          onBlur={handleBlur}
          aria-label={`${label} value`}
          aria-invalid={!isValid}
          aria-describedby={!isValid ? errorId : undefined}
          className="h-9 w-[68px] px-2 text-right text-xs font-medium tabular-nums lg:h-7"
        />
        <Select value={parsed.unit} onValueChange={handleUnitChange}>
          <SelectTrigger
            size="sm"
            aria-label={`${label} unit`}
            className="w-[62px] text-xs font-medium"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end" alignItemWithTrigger={false} className="min-w-[68px]">
            {allowedUnits.map((u) => (
              <SelectItem key={u} value={u} className="text-xs">
                {u}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </ButtonGroup>
      {!isValid && (
        <p id={errorId} role="alert" className="text-right text-xs text-destructive">
          {isBelowMin ? `Enter a value of ${min} or more.` : "Enter a valid number."}
        </p>
      )}
    </div>
  );
};
