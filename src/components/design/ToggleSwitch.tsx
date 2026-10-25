import React from "react";

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange, id }) => {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        width: "36px",
        height: "20px",
        borderRadius: "9999px",
        backgroundColor: checked ? "var(--accent, #7c3aed)" : "var(--border-color, #e2e8f0)",
        border: "none",
        cursor: "pointer",
        padding: "2px",
        transition: "background-color 0.2s ease",
        outline: "none",
        flexShrink: 0,
      }}
    >
      <span
        style={{
          display: "inline-block",
          width: "16px",
          height: "16px",
          borderRadius: "50%",
          backgroundColor: "#ffffff",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.2)",
          transform: checked ? "translateX(16px)" : "translateX(0)",
          transition: "transform 0.2s ease",
        }}
      />
    </button>
  );
};
