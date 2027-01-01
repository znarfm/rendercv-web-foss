import React from "react";
import { formatForDisplay } from "@tanstack/react-hotkeys";
import {
  Code2,
  FileCode,
  FileCode2,
  FileText,
  FileType,
  FolderArchive,
  Globe,
  Image,
  List,
  Minus,
  Monitor,
  Moon,
  Palette,
  PanelLeft,
  Plus,
  Redo2,
  Settings,
  Sun,
  Undo2,
  User,
} from "lucide-react";
import { THEME_OPTIONS } from "@/config/options";
import type { ResumeRecord } from "@/features/resumes/storage/cvStorage";
import { formatSectionTitle } from "@/features/editor/utils/sectionTypes";
import type { EditorTab } from "@/features/editor/utils/yamlAdapter";
import type { ThemeMode } from "@/utils/themeAndZoom";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { Kbd, KbdGroup } from "@/components/ui/kbd";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resumes: ResumeRecord[];
  activeResumeId: string;
  sectionKeys: string[];
  currentCvTheme: string;
  themeMode: ThemeMode;
  viewMode: "form" | "yaml";
  canUndo: boolean;
  canRedo: boolean;
  canExportPdf: boolean;
  canExportTypst: boolean;
  canExportHtml: boolean;
  canExportMarkdown: boolean;
  onSelectTab: (tab: EditorTab) => void;
  onSelectSection: (sectionKey: string) => void;
  onSelectCvTheme: (theme: string) => void;
  onSelectResume: (id: string) => void;
  onCreateResume: () => void;
  onToggleViewMode: () => void;
  onToggleSidebar: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onSetThemeMode: (mode: ThemeMode) => void;
  onExportPdf: () => void;
  onExportYaml: () => void;
  onExportTypst: () => void;
  onExportHtml: () => void;
  onExportMarkdown: () => void;
  onExportPng: () => void;
  onExportAll: () => void;
}

const TAB_ITEMS: Array<{ tab: EditorTab; label: string; icon: React.ReactNode }> = [
  { tab: "CV", label: "CV Editor", icon: <User /> },
  { tab: "Design", label: "Design & Theme", icon: <Palette /> },
  { tab: "Locale", label: "Locale & Language", icon: <Globe /> },
  { tab: "Settings", label: "Settings", icon: <Settings /> },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onOpenChange,
  resumes,
  activeResumeId,
  sectionKeys,
  currentCvTheme,
  themeMode,
  viewMode,
  canUndo,
  canRedo,
  canExportPdf,
  canExportTypst,
  canExportHtml,
  canExportMarkdown,
  onSelectTab,
  onSelectSection,
  onSelectCvTheme,
  onSelectResume,
  onCreateResume,
  onToggleViewMode,
  onToggleSidebar,
  onUndo,
  onRedo,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onSetThemeMode,
  onExportPdf,
  onExportYaml,
  onExportTypst,
  onExportHtml,
  onExportMarkdown,
  onExportPng,
  onExportAll,
}) => {
  const run = (action: () => void) => {
    onOpenChange(false);
    action();
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Command Palette"
      description="Jump between sections, themes, exports, and resumes."
      showCloseButton
    >
      <Command>
        <CommandInput placeholder="Type a command or search..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>

          <CommandGroup heading="Quick Actions">
            <CommandItem onSelect={() => run(onCreateResume)}>
              <Plus />
              <span>Create new CV</span>
            </CommandItem>
            <CommandItem onSelect={() => run(onToggleViewMode)}>
              <FileCode />
              <span>{viewMode === "yaml" ? "Switch to Form Editor" : "Switch to YAML Editor"}</span>
              <CommandShortcut>
                <Kbd>{formatForDisplay("Mod+Shift+Y")}</Kbd>
              </CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => run(onToggleSidebar)}>
              <PanelLeft />
              <span>Toggle Sidebar</span>
              <CommandShortcut>
                <Kbd>{formatForDisplay("Mod+\\")}</Kbd>
              </CommandShortcut>
            </CommandItem>
            <CommandItem disabled={!canUndo} onSelect={() => run(onUndo)}>
              <Undo2 />
              <span>Undo</span>
              <CommandShortcut>
                <Kbd>{formatForDisplay("Mod+Z")}</Kbd>
              </CommandShortcut>
            </CommandItem>
            <CommandItem disabled={!canRedo} onSelect={() => run(onRedo)}>
              <Redo2 />
              <span>Redo</span>
              <CommandShortcut>
                <Kbd>{formatForDisplay("Mod+Shift+Z")}</Kbd>
              </CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => run(onZoomIn)}>
              <Plus />
              <span>Zoom In</span>
              <CommandShortcut>
                <Kbd>{formatForDisplay("Mod+=")}</Kbd>
              </CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => run(onZoomOut)}>
              <Minus />
              <span>Zoom Out</span>
              <CommandShortcut>
                <Kbd>{formatForDisplay("Mod+-")}</Kbd>
              </CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => run(onResetZoom)}>
              <Monitor />
              <span>Fit Width (Reset Zoom)</span>
              <CommandShortcut>
                <Kbd>{formatForDisplay("Mod+0")}</Kbd>
              </CommandShortcut>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Editor Tabs">
            {TAB_ITEMS.map(({ tab, label, icon }) => (
              <CommandItem key={tab} onSelect={() => run(() => onSelectTab(tab))}>
                {icon}
                <span>{label}</span>
              </CommandItem>
            ))}
          </CommandGroup>

          {sectionKeys.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading="CV Sections">
                {sectionKeys.map((key) => (
                  <CommandItem
                    key={key}
                    value={`section ${key} ${formatSectionTitle(key)}`}
                    onSelect={() => run(() => onSelectSection(key))}
                  >
                    <List />
                    <span>{formatSectionTitle(key)}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}

          <CommandSeparator />

          <CommandGroup heading="CV Themes">
            {THEME_OPTIONS.map((t) => (
              <CommandItem
                key={t.value}
                value={`theme ${t.label} ${t.value}`}
                data-checked={currentCvTheme === t.value ? "true" : undefined}
                onSelect={() => run(() => onSelectCvTheme(t.value))}
              >
                <Palette />
                <span>{t.label}</span>
                {currentCvTheme === t.value && <span className="sr-only">(current)</span>}
                {t.description && (
                  <span className="truncate text-xs text-muted-foreground">{t.description}</span>
                )}
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Exports">
            <CommandItem disabled={!canExportPdf} onSelect={() => run(onExportPdf)}>
              <FileText />
              <span>Download PDF</span>
              <CommandShortcut>
                <Kbd>{formatForDisplay("Mod+S")}</Kbd>
              </CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => run(onExportYaml)}>
              <FileCode />
              <span>Download YAML</span>
            </CommandItem>
            <CommandItem disabled={!canExportTypst} onSelect={() => run(onExportTypst)}>
              <FileType />
              <span>Download Typst (.typ)</span>
            </CommandItem>
            <CommandItem disabled={!canExportHtml} onSelect={() => run(onExportHtml)}>
              <Code2 />
              <span>Download HTML (.html)</span>
            </CommandItem>
            <CommandItem disabled={!canExportMarkdown} onSelect={() => run(onExportMarkdown)}>
              <FileCode2 />
              <span>Download Markdown (.md)</span>
            </CommandItem>
            <CommandItem disabled={!canExportPdf} onSelect={() => run(onExportPng)}>
              <Image />
              <span>Download PNG</span>
            </CommandItem>
            <CommandItem onSelect={() => run(onExportAll)}>
              <FolderArchive />
              <span>Download All Resumes (ZIP)</span>
            </CommandItem>
          </CommandGroup>

          {resumes.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Resumes">
                {resumes.map((resume) => (
                  <CommandItem
                    key={resume.id}
                    value={`resume ${resume.title || "Untitled Resume"} ${resume.id}`}
                    data-checked={resume.id === activeResumeId ? "true" : undefined}
                    onSelect={() => run(() => onSelectResume(resume.id))}
                  >
                    <FileText />
                    <span>{resume.title || "Untitled Resume"}</span>
                    {resume.id === activeResumeId && <span className="sr-only">(current)</span>}
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}

          <CommandSeparator />

          <CommandGroup heading="Appearance">
            <CommandItem
              data-checked={themeMode === "system" ? "true" : undefined}
              onSelect={() => run(() => onSetThemeMode("system"))}
            >
              <Monitor />
              <span>System Theme</span>
              {themeMode === "system" && <span className="sr-only">(current)</span>}
            </CommandItem>
            <CommandItem
              data-checked={themeMode === "light" ? "true" : undefined}
              onSelect={() => run(() => onSetThemeMode("light"))}
            >
              <Sun />
              <span>Light Theme</span>
              {themeMode === "light" && <span className="sr-only">(current)</span>}
            </CommandItem>
            <CommandItem
              data-checked={themeMode === "dark" ? "true" : undefined}
              onSelect={() => run(() => onSetThemeMode("dark"))}
            >
              <Moon />
              <span>Dark Theme</span>
              {themeMode === "dark" && <span className="sr-only">(current)</span>}
            </CommandItem>
          </CommandGroup>
        </CommandList>
        <div className="flex items-center justify-between border-t border-border bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <KbdGroup>
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd>
              </KbdGroup>
              Navigate
            </span>
            <span className="flex items-center gap-1">
              <Kbd>↵</Kbd>
              Select
            </span>
          </div>
          <span className="flex items-center gap-1">
            <Kbd>Esc</Kbd>
            Close
          </span>
        </div>
      </Command>
    </CommandDialog>
  );
};
