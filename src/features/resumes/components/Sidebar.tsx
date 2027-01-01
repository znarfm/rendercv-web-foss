import React, { useState, useRef, useEffect } from "react";
import { formatForDisplay } from "@tanstack/react-hotkeys";
import {
  HelpCircle,
  HardDrive,
  FolderSync,
  RefreshCw,
  Unlink,
  Plus,
  Search,
  Upload,
  FileText,
  Download,
  Code2,
  ArrowUpRight,
  MoreVertical,
  Pencil,
  Copy,
  Trash2,
  Check,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { ResumeRecord } from "@/features/resumes/storage/cvStorage";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar as ShadcnSidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";

interface SidebarFolderSyncProps {
  supported: boolean;
  folderName: string | null;
  syncing: boolean;
  onConnect: () => void;
  onSyncNow: () => void;
  onDisconnect: () => void;
}

interface SidebarProps {
  resumes: ResumeRecord[];
  activeId: string;
  onSelect: (id: string) => void;
  onCreateNew: () => void;
  onImportYaml: (title: string, yaml: string) => void;
  onImportZip?: (file: File) => void;
  onRename: (id: string, newTitle: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onDownloadAll: () => void;
  folderSync?: SidebarFolderSyncProps;
  onOpenCommandPalette?: () => void;
}

const MeinardLogo: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="36 128 440 256"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <rect x="36" y="128" width="28" height="256" />
    <rect x="64" y="128" width="28" height="28" />
    <rect x="64" y="356" width="28" height="28" />
    <rect x="108" y="164" width="28" height="184" />
    <rect x="204" y="164" width="28" height="184" />
    <rect x="136" y="164" width="68" height="28" />
    <rect x="156" y="192" width="28" height="88" />
    <rect x="256" y="164" width="28" height="184" />
    <rect x="284" y="164" width="58" height="28" />
    <rect x="284" y="240" width="48" height="28" />
    <rect x="356" y="320" width="48" height="28" />
    <rect x="448" y="128" width="28" height="256" />
    <rect x="420" y="128" width="28" height="28" />
    <rect x="420" y="356" width="28" height="28" />
  </svg>
);

export const Sidebar: React.FC<SidebarProps> = ({
  resumes,
  activeId,
  onSelect,
  onCreateNew,
  onImportYaml,
  onImportZip,
  onRename,
  onDuplicate,
  onDelete,
  onDownloadAll,
  folderSync,
  onOpenCommandPalette,
}) => {
  type SidebarUiState =
    | { mode: "idle" }
    | { mode: "renaming"; id: string; value: string; error: string | null }
    | { mode: "confirm-delete"; record: ResumeRecord }
    | { mode: "help" };

  const [uiState, setUiState] = useState<SidebarUiState>({ mode: "idle" });

  const renamingId = uiState.mode === "renaming" ? uiState.id : null;
  const renameValue = uiState.mode === "renaming" ? uiState.value : "";
  const renameError = uiState.mode === "renaming" ? uiState.error : null;
  const pendingDelete = uiState.mode === "confirm-delete" ? uiState.record : null;
  const helpOpen = uiState.mode === "help";

  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const createNewButtonRef = useRef<HTMLButtonElement | null>(null);
  const rowButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const pendingFocusRef = useRef<{ type: "row"; id: string } | { type: "create" } | null>(null);

  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  useEffect(() => {
    if (uiState.mode !== "idle" || !pendingFocusRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    window.requestAnimationFrame(() => {
      if (target.type === "row") {
        rowButtonRefs.current.get(target.id)?.focus();
      } else {
        createNewButtonRef.current?.focus();
      }
    });
  }, [uiState.mode, resumes]);

  const startRename = (cv: ResumeRecord) => {
    setUiState({ mode: "renaming", id: cv.id, value: cv.title, error: null });
  };

  const cancelRename = (id: string) => {
    pendingFocusRef.current = { type: "row", id };
    setUiState({ mode: "idle" });
  };

  const commitRename = (id: string) => {
    if (uiState.mode !== "renaming" || uiState.id !== id) return;
    const trimmed = uiState.value.trim();
    if (!trimmed) {
      setUiState({ mode: "renaming", id, value: uiState.value, error: "Name cannot be empty." });
      renameInputRef.current?.focus();
      return;
    }
    onRename(id, trimmed);
    pendingFocusRef.current = { type: "row", id };
    setUiState({ mode: "idle" });
  };

  const confirmDelete = () => {
    if (uiState.mode !== "confirm-delete") return;
    const idx = resumes.findIndex((cv) => cv.id === uiState.record.id);
    const nextRecord = idx >= 0 ? (resumes[idx + 1] ?? resumes[idx - 1]) : undefined;
    pendingFocusRef.current = nextRecord ? { type: "row", id: nextRecord.id } : { type: "create" };
    onDelete(uiState.record.id);
    setUiState({ mode: "idle" });
  };

  return (
    <>
      <ShadcnSidebar collapsible="offcanvas" className="select-none">
        <SidebarHeader className="gap-2 px-3 pt-0 pb-2">
          {/* Brand Header */}
          <div className="flex h-12 items-center gap-2 px-1">
            <Logo className="size-5 shrink-0 text-foreground" />
            <span className="text-base font-semibold tracking-tight text-foreground">RenderCV</span>
            <Badge
              variant="secondary"
              className="h-5 px-1.5 text-[11px] font-medium text-muted-foreground"
            >
              OSS
            </Badge>
          </div>

          {onOpenCommandPalette && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenCommandPalette}
              className="w-full justify-between border border-border text-xs text-muted-foreground hover:text-foreground lg:hidden"
            >
              <span className="flex items-center gap-1.5">
                <Search className="size-3.5" />
                Search commands
              </span>
              <Kbd className="h-4 px-1 text-[11px]">{formatForDisplay("Mod+K")}</Kbd>
            </Button>
          )}

          {/* Action: Create New CV */}
          <Button
            ref={createNewButtonRef}
            variant="outline"
            onClick={onCreateNew}
            className="w-full justify-start bg-card"
          >
            <Plus className="size-4" />
            Create new CV
          </Button>

          {/* Action: Import YAML / ZIP */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".yaml,.yml,.zip"
            tabIndex={-1}
            aria-hidden="true"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.name.toLowerCase().endsWith(".zip")) {
                if (onImportZip) {
                  onImportZip(file);
                } else {
                  toast.error("ZIP import is not available");
                }
              } else if (/\.(ya?ml)$/i.test(file.name)) {
                const title = file.name.replace(/\.(ya?ml)$/i, "");
                void file
                  .text()
                  .then((content) => {
                    onImportYaml(title, content);
                  })
                  .catch((err) => {
                    toast.error(`Failed to read "${file.name}"`, {
                      description: err instanceof Error ? err.message : String(err),
                    });
                  });
              } else {
                toast.error("Unsupported file type", {
                  description: "Please select a .yaml, .yml, or .zip file.",
                });
              }
              e.target.value = "";
            }}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="w-full justify-start border border-dashed border-border text-xs text-muted-foreground hover:text-foreground"
          >
            <Upload className="size-3.5" />
            Import YAML / ZIP
          </Button>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup className="px-3">
            <SidebarGroupLabel className="h-7 px-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground">
              CVs
            </SidebarGroupLabel>
            <SidebarGroupContent>
              {resumes.length === 0 ? (
                <Empty className="gap-2 border border-dashed border-border px-3 py-6">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <FileText className="size-4" />
                    </EmptyMedia>
                    <EmptyTitle className="text-xs">No resumes yet</EmptyTitle>
                    <EmptyDescription className="text-xs">
                      Create a new CV or import a YAML file.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <SidebarMenu className="gap-0.5">
                  {resumes.map((cv) => {
                    const isActive = cv.id === activeId;
                    const isRenaming = renamingId === cv.id;

                    if (isRenaming) {
                      const renameErrorId = `sidebar-rename-error-${cv.id}`;
                      return (
                        <SidebarMenuItem key={cv.id}>
                          <div className="flex w-full items-center gap-1 rounded-md border border-border bg-secondary p-1">
                            <Input
                              ref={renameInputRef}
                              aria-label="Rename resume"
                              aria-invalid={Boolean(renameError)}
                              aria-describedby={renameError ? renameErrorId : undefined}
                              value={renameValue}
                              onChange={(e) =>
                                setUiState({
                                  mode: "renaming",
                                  id: cv.id,
                                  value: e.target.value,
                                  error: null,
                                })
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") commitRename(cv.id);
                                if (e.key === "Escape") cancelRename(cv.id);
                              }}
                              className="h-9 bg-card px-2 text-base lg:h-7 lg:text-xs"
                            />
                            <ButtonGroup aria-label="Rename actions">
                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <Button
                                      variant="ghost"
                                      size="icon-xs"
                                      aria-label="Save rename"
                                      onMouseDown={(e) => e.preventDefault()}
                                      onClick={() => commitRename(cv.id)}
                                      className="size-9 text-primary hover:text-primary lg:size-6"
                                    />
                                  }
                                >
                                  <Check className="size-3.5" />
                                </TooltipTrigger>
                                <TooltipContent side="top">Save</TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <Button
                                      variant="ghost"
                                      size="icon-xs"
                                      aria-label="Cancel rename"
                                      onMouseDown={(e) => e.preventDefault()}
                                      onClick={() => cancelRename(cv.id)}
                                      className="size-9 text-muted-foreground lg:size-6"
                                    />
                                  }
                                >
                                  <X className="size-3.5" />
                                </TooltipTrigger>
                                <TooltipContent side="top">Cancel</TooltipContent>
                              </Tooltip>
                            </ButtonGroup>
                          </div>
                          {renameError && (
                            <p
                              id={renameErrorId}
                              role="alert"
                              className="mt-1 px-1 text-xs text-destructive"
                            >
                              {renameError}
                            </p>
                          )}
                        </SidebarMenuItem>
                      );
                    }

                    return (
                      <SidebarMenuItem key={cv.id}>
                        <SidebarMenuButton
                          ref={(el) => {
                            if (el) {
                              rowButtonRefs.current.set(cv.id, el);
                            } else {
                              rowButtonRefs.current.delete(cv.id);
                            }
                          }}
                          isActive={isActive}
                          aria-current={isActive ? "true" : undefined}
                          onClick={() => onSelect(cv.id)}
                          className={cn(
                            "h-10 border px-2.5 pr-9 text-[13px] lg:h-8 lg:pr-7",
                            isActive
                              ? "border-border bg-secondary font-semibold text-foreground hover:bg-secondary data-active:bg-secondary data-active:font-semibold"
                              : "border-transparent font-normal text-muted-foreground",
                          )}
                          title={`${cv.title || "Untitled Resume"} — saved locally in this browser`}
                        >
                          <span className="truncate">{cv.title || "Untitled Resume"}</span>
                        </SidebarMenuButton>

                        <DropdownMenu>
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <DropdownMenuTrigger
                                  render={
                                    <SidebarMenuAction
                                      showOnHover={!isActive}
                                      aria-label={`Options for ${cv.title || "Untitled Resume"}`}
                                      className={cn(
                                        "top-1/2 right-1 size-9 -translate-y-1/2 peer-data-[size=default]/menu-button:top-1/2 lg:size-6",
                                        isActive
                                          ? "opacity-100"
                                          : "opacity-100 lg:opacity-60 lg:group-hover/menu-item:opacity-100 lg:focus-visible:opacity-100",
                                      )}
                                    />
                                  }
                                />
                              }
                            >
                              <MoreVertical className="size-3.5" />
                            </TooltipTrigger>
                            <TooltipContent side="right">Resume options</TooltipContent>
                          </Tooltip>
                          <DropdownMenuContent align="end" className="w-auto min-w-36">
                            <DropdownMenuItem onClick={() => startRename(cv)}>
                              <Pencil className="size-3.5" />
                              Rename
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onDuplicate(cv.id)}>
                              <Copy className="size-3.5" />
                              Duplicate
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => setUiState({ mode: "confirm-delete", record: cv })}
                            >
                              <Trash2 className="size-3.5" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              )}
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarSeparator className="mx-3" />

        <SidebarFooter className="p-3">
          <div
            className="mb-2 flex items-center gap-2 px-2 text-[11px] text-muted-foreground"
            title="Changes autosave to this browser only. Nothing is uploaded."
          >
            <HardDrive className="size-4 shrink-0" />
            <span>Saved in this browser only</span>
          </div>
          {folderSync && (
            <div className="mb-2 flex flex-col gap-1 px-1">
              {folderSync.folderName ? (
                <div className="flex items-center gap-1 rounded-md border border-border bg-secondary/50 px-2 py-1 text-[11px]">
                  <FolderSync className="size-3.5 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                    {folderSync.folderName}
                  </span>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Sync local folder now"
                          disabled={folderSync.syncing}
                          onClick={folderSync.onSyncNow}
                          className="size-9 text-muted-foreground hover:text-foreground lg:size-6"
                        />
                      }
                    >
                      <RefreshCw className={cn("size-3", folderSync.syncing && "animate-spin")} />
                    </TooltipTrigger>
                    <TooltipContent side="top">Sync now</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Disconnect local folder"
                          onClick={folderSync.onDisconnect}
                          className="size-9 text-muted-foreground hover:text-foreground lg:size-6"
                        />
                      }
                    >
                      <Unlink className="size-3" />
                    </TooltipTrigger>
                    <TooltipContent side="top">Disconnect folder</TooltipContent>
                  </Tooltip>
                </div>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={folderSync.onConnect}
                    disabled={!folderSync.supported}
                    aria-describedby={
                      !folderSync.supported ? "folder-sync-unsupported-hint" : undefined
                    }
                    title={
                      folderSync.supported
                        ? "Sync resumes as .yaml files with a local folder for MCP agents"
                        : undefined
                    }
                    className="h-9 w-full justify-start border border-dashed border-border px-2 text-xs text-muted-foreground hover:text-foreground lg:h-7"
                  >
                    <FolderSync className="size-3.5" />
                    <span>
                      {folderSync.supported ? "Sync local folder" : "Folder sync unavailable"}
                    </span>
                  </Button>
                  {!folderSync.supported && (
                    <p
                      id="folder-sync-unsupported-hint"
                      className="px-1 text-xs text-muted-foreground"
                    >
                      Folder sync requires Chromium (Chrome/Edge). Use Import YAML / Export ZIP
                      instead.
                    </p>
                  )}
                </>
              )}
            </div>
          )}
          <SidebarMenu className="gap-0.5">
            <SidebarMenuItem>
              <SidebarMenuButton
                size="sm"
                onClick={() => setUiState({ mode: "help" })}
                className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground lg:h-7"
              >
                <HelpCircle className="size-3.5" />
                <span>Help &amp; shortcuts</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="sm"
                onClick={onDownloadAll}
                className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground lg:h-7"
              >
                <Download className="size-3.5" />
                <span>Download all data</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="sm"
                className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground lg:h-7"
                render={
                  <a
                    href="https://github.com/rendercv/rendercv"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="RenderCV Core (MIT) on GitHub"
                  />
                }
              >
                <Code2 className="size-3.5" />
                <span>RenderCV Core (MIT)</span>
                <ArrowUpRight className="ml-auto size-3.5 opacity-60" />
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="sm"
                className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground lg:h-7"
                render={
                  <a
                    href="https://meinard.dev"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Made by Meinard (meinard.dev)"
                  />
                }
              >
                <MeinardLogo className="size-3.5" />
                <span>Made by Meinard</span>
                <ArrowUpRight className="ml-auto size-3.5 opacity-60" />
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </ShadcnSidebar>

      <Dialog
        open={helpOpen}
        onOpenChange={(open) => setUiState(open ? { mode: "help" } : { mode: "idle" })}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Help &amp; shortcuts</DialogTitle>
            <DialogDescription>
              Keyboard shortcuts, field notes, and links to RenderCV documentation.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 text-xs">
            <section className="flex flex-col gap-2">
              <h3 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Keyboard shortcuts
              </h3>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {[
                  ["Command palette", "Mod+K"],
                  ["Toggle sidebar", "Mod+\\"],
                  ["Undo", "Mod+Z"],
                  ["Redo", "Mod+Shift+Z"],
                  ["Form / YAML view", "Mod+Shift+Y"],
                  ["Download PDF", "Mod+S"],
                  ["Zoom out", "Mod+-"],
                  ["Zoom in", "Mod+="],
                  ["Fit width", "Mod+0"],
                ].map(([label, shortcut]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border px-2 py-1.5"
                  >
                    <span>{label}</span>
                    <Kbd className="shrink-0 text-[11px]">
                      {formatForDisplay(shortcut as Parameters<typeof formatForDisplay>[0])}
                    </Kbd>
                  </div>
                ))}
              </div>
            </section>
            <section className="flex flex-col gap-2">
              <h3 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Field notes
              </h3>
              <dl className="flex flex-col gap-2">
                <div>
                  <dt className="font-medium text-foreground">Top Note</dt>
                  <dd className="text-muted-foreground">
                    Text printed above page 1; uses LAST_UPDATED and CURRENT_DATE placeholders.
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-foreground">E.164</dt>
                  <dd className="text-muted-foreground">
                    International phone format with country code and no spaces, e.g. +12025550123.
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-foreground">No-hyphen</dt>
                  <dd className="text-muted-foreground">
                    Justified paragraphs without automatic hyphenation.
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-foreground">Connections</dt>
                  <dd className="text-muted-foreground">
                    Contact links in the header (email, phone, website, social profiles).
                  </dd>
                </div>
              </dl>
            </section>
            <section className="flex flex-col gap-2">
              <h3 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Documentation
              </h3>
              <div className="flex flex-wrap gap-2">
                <a
                  href="https://docs.rendercv.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="RenderCV documentation"
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
                >
                  RenderCV docs
                  <ArrowUpRight className="size-3.5" />
                </a>
                <a
                  href="https://github.com/rendercv/rendercv"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="RenderCV GitHub repository"
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
                >
                  GitHub repo
                  <ArrowUpRight className="size-3.5" />
                </a>
              </div>
            </section>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setUiState({ mode: "idle" });
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete resume?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{pendingDelete?.title || "Untitled Resume"}&rdquo; will be permanently deleted
              from local storage.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
