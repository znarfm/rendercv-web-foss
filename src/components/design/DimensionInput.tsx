import React from "react";
import { parseDimension, formatDimension, VALID_UNITS } from "../../utils/designFormatters";

interface DimensionInputProps {
  value?: string;
  onChange: (val: string) => void;
  allowedUnits?: readonly string[];
}

export const DimensionInput: React.FC<DimensionInputProps> = ({
  value = "0 in",
  onChange,
  allowedUnits = VALID_UNITS,
}) => {
  const parsed = parseDimension(value);

  const handleValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    onChange(formatDimension(val, parsed.unit));
  };

  const handleUnitChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const unit = e.target.value;
    onChange(formatDimension(parsed.value, unit));
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
      <input
        type="number"
        step="0.01"
        value={parsed.value}
        onChange={handleValueChange}
        style={{
          width: "56px",
          textAlign: "right",
          background: "transparent",
          border: "none",
          borderBottom: "1px solid var(--border-color)",
          color: "var(--text-primary)",
          fontSize: "13px",
          fontWeight: 500,
          padding: "2px 4px",
          outline: "none",
        }}
      />
      <select
        value={parsed.unit}
        onChange={handleUnitChange}
        style={{
          background: "transparent",
          border: "none",
          color: "var(--text-primary)",
          fontSize: "13px",
          fontWeight: 500,
          cursor: "pointer",
          outline: "none",
          padding: "2px 0",
        }}
      >
        {allowedUnits.map((u) => (
          <option
            key={u}
            value={u}
            style={{ background: "var(--bg-card)", color: "var(--text-primary)" }}
          >
            {u}
          </option>
        ))}
      </select>
    </div>
  );
};
