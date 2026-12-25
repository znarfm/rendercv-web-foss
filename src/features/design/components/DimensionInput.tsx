import React from "react";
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
}

export const DimensionInput: React.FC<DimensionInputProps> = ({
  value = "0 in",
  onChange,
  allowedUnits = VALID_UNITS,
  label = "Dimension",
}) => {
  const parsed = parseDimension(value);

  const handleValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(formatDimension(e.target.value, parsed.unit));
  };

  const handleUnitChange = (unit: string | null) => {
    if (!unit) return;
    onChange(formatDimension(parsed.value, unit));
  };

  return (
    <ButtonGroup className="shrink-0">
      <Input
        type="number"
        step="0.01"
        value={parsed.value}
        onChange={handleValueChange}
        aria-label={`${label} value`}
        className="h-7 w-[68px] px-2 text-right text-xs font-medium tabular-nums pointer-coarse:h-9"
      />
      <Select value={parsed.unit} onValueChange={handleUnitChange}>
        <SelectTrigger
          size="sm"
          aria-label={`${label} unit`}
          className="w-[62px] text-xs font-medium pointer-coarse:h-9"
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
  );
};
