import React, { useState, useRef, useEffect } from "react";
import {
  Plus,
  Upload,
  FileText,
  Download,
  Code2,
  ExternalLink,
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
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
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
}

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
}) => {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState<string>("");
  const [pendingDelete, setPendingDelete] = useState<ResumeRecord | null>(null);

  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  const startRename = (cv: ResumeRecord) => {
    setRenamingId(cv.id);
    setRenameValue(cv.title);
  };

  const commitRename = (id: string) => {
    const trimmed = renameValue.trim();
    if (trimmed) {
      onRename(id, trimmed);
    }
    setRenamingId(null);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    onDelete(pendingDelete.id);
    setPendingDelete(null);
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

          {/* Action: Create New CV */}
          <Button variant="outline" onClick={onCreateNew} className="w-full justify-start bg-card">
            <Plus className="size-4" />
            Create new CV
          </Button>

          {/* Action: Import YAML / ZIP */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".yaml,.yml,.zip"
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
              } else {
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
                      return (
                        <SidebarMenuItem key={cv.id}>
                          <div className="flex w-full items-center gap-1 rounded-md border border-border bg-secondary p-1">
                            <Input
                              ref={renameInputRef}
                              aria-label="Rename resume"
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") commitRename(cv.id);
                                if (e.key === "Escape") setRenamingId(null);
                              }}
                              className="h-7 bg-card px-2 text-xs"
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
                                      className="size-8 text-primary hover:text-primary sm:size-6"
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
                                      onClick={() => setRenamingId(null)}
                                      className="size-8 text-muted-foreground sm:size-6"
                                    />
                                  }
                                >
                                  <X className="size-3.5" />
                                </TooltipTrigger>
                                <TooltipContent side="top">Cancel</TooltipContent>
                              </Tooltip>
                            </ButtonGroup>
                          </div>
                        </SidebarMenuItem>
                      );
                    }

                    return (
                      <SidebarMenuItem key={cv.id}>
                        <SidebarMenuButton
                          isActive={isActive}
                          onClick={() => onSelect(cv.id)}
                          className={cn(
                            "h-10 border px-2.5 pr-9 text-[13px] sm:h-8 sm:pr-7",
                            isActive
                              ? "border-border bg-secondary font-semibold text-foreground hover:bg-secondary data-active:bg-secondary data-active:font-semibold"
                              : "border-transparent font-normal text-muted-foreground",
                          )}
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
                                        "top-1/2 right-1 size-8 -translate-y-1/2 peer-data-[size=default]/menu-button:top-1/2 sm:size-6",
                                        isActive
                                          ? "opacity-100"
                                          : "opacity-100 sm:opacity-60 sm:group-hover/menu-item:opacity-100 sm:focus-visible:opacity-100",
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
                              onClick={() => setPendingDelete(cv)}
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
          <SidebarMenu className="gap-0.5">
            <SidebarMenuItem>
              <SidebarMenuButton
                size="sm"
                onClick={onDownloadAll}
                className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground sm:h-7"
              >
                <Download className="size-3.5" />
                <span>Download all data</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="sm"
                className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground sm:h-7"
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
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="sm"
                className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground sm:h-7"
                render={
                  <a
                    href="https://meinard.dev"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Made by Meinard (meinard.dev)"
                  />
                }
              >
                <ExternalLink className="size-3.5" />
                <span>Made by Meinard</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </ShadcnSidebar>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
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
