import { useHotkey, useHotkeys } from "@tanstack/react-hotkeys";

interface UseAppHotkeysOptions {
  canUndo: boolean;
  canRedo: boolean;
  canExportPdf: boolean;
  onToggleCommandPalette: () => void;
  onToggleSidebar: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleViewMode: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onExportPdf: () => void;
}

export function useAppHotkeys({
  canUndo,
  canRedo,
  canExportPdf,
  onToggleCommandPalette,
  onToggleSidebar,
  onUndo,
  onRedo,
  onToggleViewMode,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onExportPdf,
}: UseAppHotkeysOptions) {
  // Mod+K works anywhere (including inside inputs and Monaco) to toggle Command Palette
  useHotkey("Mod+K", onToggleCommandPalette, {
    ignoreInputs: false,
    preventDefault: true,
  });

  useHotkey("Mod+\\", onToggleSidebar, {
    ignoreInputs: false,
    preventDefault: true,
  });

  useHotkey("Mod+S", onExportPdf, {
    ignoreInputs: false,
    preventDefault: true,
    enabled: canExportPdf,
  });

  useHotkeys(
    [
      {
        hotkey: "Mod+Z",
        callback: onUndo,
        options: { enabled: canUndo, preventDefault: true },
      },
      {
        hotkey: "Mod+Shift+Z",
        callback: onRedo,
        options: { enabled: canRedo, preventDefault: true },
      },
      {
        hotkey: "Mod+Y",
        callback: onRedo,
        options: { enabled: canRedo, preventDefault: true },
      },
      {
        hotkey: "Mod+Shift+Y",
        callback: onToggleViewMode,
        options: { preventDefault: true },
      },
      {
        hotkey: "Mod+=",
        callback: onZoomIn,
        options: { preventDefault: true },
      },
      {
        hotkey: "Mod+-",
        callback: onZoomOut,
        options: { preventDefault: true },
      },
      {
        hotkey: "Mod+0",
        callback: onResetZoom,
        options: { preventDefault: true },
      },
    ],
    {
      ignoreInputs: true,
    },
  );
}
