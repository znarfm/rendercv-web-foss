import React from "react";
import { Switch } from "@/components/ui/switch";

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange, id }) => {
  return (
    <Switch
      id={id}
      checked={checked}
      onCheckedChange={(nextChecked) => onChange(nextChecked)}
      className="cursor-pointer"
    />
  );
};
