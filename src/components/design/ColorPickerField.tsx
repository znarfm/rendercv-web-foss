import React, { useRef } from "react";
import { rgbToHex, hexToRgb } from "../../utils/designFormatters";

interface ColorPickerFieldProps {
  label: string;
  value?: string;
  onChange: (val: string) => void;
}

export const ColorPickerField: React.FC<ColorPickerFieldProps> = ({
  label,
  value = "rgb(0, 0, 0)",
  onChange,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const hex = rgbToHex(value);

  const handleHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(hexToRgb(e.target.value));
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "8px 0",
        borderBottom: "1px solid var(--border-color)",
      }}
    >
      <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{label}</span>
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          style={{
            width: "18px",
            height: "18px",
            borderRadius: "50%",
            backgroundColor: hex,
            border: "1px solid var(--border-color)",
            cursor: "pointer",
            padding: 0,
            outline: "none",
          }}
          title={`Click to pick color (${value})`}
        />
        <input
          ref={inputRef}
          type="color"
          value={hex}
          onChange={handleHexChange}
          style={{ position: "absolute", opacity: 0, pointerEvents: "none", width: 0, height: 0 }}
        />
        <span
          style={{
            fontFamily: "monospace",
            fontSize: "12px",
            color: "var(--text-primary)",
            minWidth: "125px",
            textAlign: "right",
          }}
        >
          {value}
        </span>
      </div>
    </div>
  );
};
