import { formatForDisplay } from "@tanstack/react-hotkeys";
import { Minus, Monitor, Moon, PanelLeft, Plus, Redo2, Search, Sun, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { ThemeMode } from "@/utils/themeAndZoom";
import { ExportMenu, type ExportMenuProps } from "./ExportMenu";

interface AppHeaderProps extends ExportMenuProps {
  sidebarToggleLabel: string;
  onToggleSidebar: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onOpenCommandPalette: () => void;
  viewMode: "form" | "yaml";
  onChangeViewMode: (mode: "form" | "yaml") => void;
  zoom: number;
  fitWidth: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  themeMode: ThemeMode;
  onSetThemeMode: (mode: ThemeMode) => void;
}

export function AppHeader({
  sidebarToggleLabel,
  onToggleSidebar,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenCommandPalette,
  viewMode,
  onChangeViewMode,
  zoom,
  fitWidth,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  themeMode,
  onSetThemeMode,
  ...exportProps
}: AppHeaderProps) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-1.5 border-b border-border bg-[var(--bg-header)] px-2.5 sm:gap-2 sm:px-3.5">
      {/* Left group: Sidebar Toggle + History (Undo / Redo) */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={sidebarToggleLabel}
                onClick={onToggleSidebar}
                className="size-9 text-muted-foreground hover:text-foreground sm:size-7"
              />
            }
          >
            <PanelLeft className="size-4" />
          </TooltipTrigger>
          <TooltipContent side="bottom" className="gap-2">
            <span>{sidebarToggleLabel}</span>
            <Kbd>{formatForDisplay("Mod+\\")}</Kbd>
          </TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="mx-0.5 h-4" />

        <ButtonGroup aria-label="History">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Undo"
                  onClick={onUndo}
                  disabled={!canUndo}
                  className="size-9 text-muted-foreground hover:text-foreground sm:size-7"
                />
              }
            >
              <Undo2 className="size-4" />
            </TooltipTrigger>
            <TooltipContent side="bottom" className="gap-2">
              <span>Undo</span>
              <Kbd>{formatForDisplay("Mod+Z")}</Kbd>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Redo"
                  onClick={onRedo}
                  disabled={!canRedo}
                  className="size-9 text-muted-foreground hover:text-foreground sm:size-7"
                />
              }
            >
              <Redo2 className="size-4" />
            </TooltipTrigger>
            <TooltipContent side="bottom" className="gap-2">
              <span>Redo</span>
              <Kbd>{formatForDisplay("Mod+Shift+Z")}</Kbd>
            </TooltipContent>
          </Tooltip>
        </ButtonGroup>
      </div>

      {/* Right group: Search, YAML Toggle, Zoom, Export, Theme */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Open command palette"
                onClick={onOpenCommandPalette}
                className="hidden size-7 bg-secondary/40 text-muted-foreground hover:text-foreground sm:inline-flex lg:hidden"
              />
            }
          >
            <Search className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent side="bottom" className="gap-2">
            <span>Command palette</span>
            <Kbd>{formatForDisplay("Mod+K")}</Kbd>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                aria-label="Open command palette"
                onClick={onOpenCommandPalette}
                className="hidden h-7 gap-1.5 bg-secondary/40 px-2.5 text-xs font-normal text-muted-foreground hover:text-foreground lg:inline-flex"
              />
            }
          >
            <Search className="size-3.5" />
            <span>Search</span>
            <Kbd className="ml-1 h-4 px-1 text-[11px]">{formatForDisplay("Mod+K")}</Kbd>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="gap-2">
            <span>Command palette</span>
            <Kbd>{formatForDisplay("Mod+K")}</Kbd>
          </TooltipContent>
        </Tooltip>

        {/* Form / YAML Toggle */}
        <label
          htmlFor="yaml-view-toggle"
          className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors select-none sm:h-7 sm:gap-2 ${
            viewMode === "yaml"
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
          }`}
        >
          <Switch
            id="yaml-view-toggle"
            checked={viewMode === "yaml"}
            onCheckedChange={(checked) => onChangeViewMode(checked ? "yaml" : "form")}
          />
          <span>YAML</span>
        </label>

        <Separator orientation="vertical" className="hidden h-4 sm:block" />

        {/* Zoom Controls */}
        <ButtonGroup aria-label="Zoom controls" className="hidden sm:flex">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Zoom Out"
                  onClick={onZoomOut}
                  className="size-7 bg-secondary/40 text-muted-foreground hover:text-foreground pointer-coarse:size-9"
                />
              }
            >
              <Minus className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent side="bottom" className="gap-2">
              <span>Zoom out</span>
              <Kbd>{formatForDisplay("Mod+-")}</Kbd>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="sm"
                  aria-label="Fit width"
                  onClick={onResetZoom}
                  className="h-7 min-w-11 bg-secondary/40 px-2 text-center text-xs font-semibold tabular-nums pointer-coarse:h-9 pointer-coarse:min-w-12"
                />
              }
            >
              {fitWidth ? "Fit" : `${zoom}%`}
            </TooltipTrigger>
            <TooltipContent side="bottom" className="gap-2">
              <span>Fit width</span>
              <Kbd>{formatForDisplay("Mod+0")}</Kbd>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Zoom In"
                  onClick={onZoomIn}
                  className="size-7 bg-secondary/40 text-muted-foreground hover:text-foreground pointer-coarse:size-9"
                />
              }
            >
              <Plus className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent side="bottom" className="gap-2">
              <span>Zoom in</span>
              <Kbd>{formatForDisplay("Mod+=")}</Kbd>
            </TooltipContent>
          </Tooltip>
        </ButtonGroup>

        <Separator orientation="vertical" className="hidden h-4 sm:block" />

        {/* Export Controls + Theme Toggle */}
        <div className="flex items-center gap-1.5">
          <ExportMenu {...exportProps} />

          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger
                render={
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="outline"
                        size="icon-sm"
                        aria-label={`Theme: ${themeMode}`}
                        className="size-9 bg-secondary/40 text-muted-foreground hover:text-foreground sm:size-7"
                      />
                    }
                  />
                }
              >
                {themeMode === "system" ? (
                  <Monitor className="size-4" />
                ) : themeMode === "dark" ? (
                  <Moon className="size-4" />
                ) : (
                  <Sun className="size-4" />
                )}
              </TooltipTrigger>
              <TooltipContent side="bottom">Theme: {themeMode}</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end" className="w-auto min-w-36">
              <DropdownMenuRadioGroup
                value={themeMode}
                onValueChange={(value) => {
                  if (value === "system" || value === "light" || value === "dark") {
                    onSetThemeMode(value);
                  }
                }}
              >
                <DropdownMenuRadioItem value="system">
                  <Monitor className="size-3.5" />
                  System
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="light">
                  <Sun className="size-3.5" />
                  Light
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark">
                  <Moon className="size-3.5" />
                  Dark
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
