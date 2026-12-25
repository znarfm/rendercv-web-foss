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
import type { ResumeRecord } from "../utils/cvStorage";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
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
  collapsed: boolean;
  resumes: ResumeRecord[];
  activeId: string;
  onSelect: (id: string) => void;
  onCreateNew: () => void;
  onImportYaml: (title: string, yaml: string) => void;
  onRename: (id: string, newTitle: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onDownloadAll: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  resumes,
  activeId,
  onSelect,
  onCreateNew,
  onImportYaml,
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

  if (collapsed) {
    return null;
  }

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
    <aside className="flex h-full min-h-0 w-full shrink-0 flex-col bg-sidebar px-3 py-4 text-sidebar-foreground select-none md:w-[250px] md:border-r md:border-sidebar-border">
      {/* Brand Header */}
      <div className="mb-5 flex items-center gap-2 px-1">
        <Logo className="size-6 shrink-0 text-foreground" />
        <span className="text-base font-bold tracking-tight text-foreground">RenderCV</span>
        <Badge variant="secondary" className="px-1.5 text-[10px]">
          OSS
        </Badge>
      </div>

      {/* Action: Create New CV */}
      <Button
        variant="outline"
        onClick={onCreateNew}
        className="mb-2.5 w-full justify-start bg-card"
      >
        <Plus className="size-4" />
        Create new CV
      </Button>

      {/* Action: Import YAML */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".yaml,.yml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const title = file.name.replace(/\.(ya?ml)$/i, "");
          void file.text().then((content) => {
            onImportYaml(title, content);
          });
          e.target.value = "";
        }}
      />
      <Button
        variant="ghost"
        size="sm"
        onClick={() => fileInputRef.current?.click()}
        className="mb-5 w-full justify-start border border-dashed border-border text-xs text-muted-foreground hover:text-foreground"
      >
        <Upload className="size-3.5" />
        Import YAML
      </Button>

      {/* CV List */}
      <ScrollArea className="-mx-1 min-h-0 flex-1 px-1">
        <div className="mb-2 px-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          CVs
        </div>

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
          <div className="flex flex-col gap-0.5 pb-2">
            {resumes.map((cv) => {
              const isActive = cv.id === activeId;
              const isRenaming = renamingId === cv.id;

              return (
                <div
                  key={cv.id}
                  className={cn(
                    "group/row flex items-center rounded-md border transition-colors",
                    isActive
                      ? "border-border bg-secondary text-foreground"
                      : "border-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  {isRenaming ? (
                    <div className="flex w-full items-center gap-1 p-1">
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
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onSelect(cv.id)}
                        className={cn(
                          "min-w-0 flex-1 truncate rounded-md px-2.5 py-2.5 text-left text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50 sm:py-1.5",
                          isActive ? "font-semibold text-foreground" : "font-normal",
                        )}
                      >
                        {cv.title || "Untitled Resume"}
                      </button>

                      <DropdownMenu>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <DropdownMenuTrigger
                                render={
                                  <Button
                                    variant="ghost"
                                    size="icon-xs"
                                    aria-label={`Options for ${cv.title || "Untitled Resume"}`}
                                    className={cn(
                                      "mr-0.5 size-9 text-muted-foreground hover:text-foreground sm:size-6",
                                      isActive
                                        ? "opacity-100"
                                        : "opacity-100 sm:opacity-60 sm:group-hover/row:opacity-100 sm:focus-visible:opacity-100",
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
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>

      <Separator className="my-3" />

      {/* Bottom links */}
      <div className="flex flex-col gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={onDownloadAll}
          className="h-9 w-full justify-start px-2 text-xs text-muted-foreground hover:text-foreground sm:h-7"
        >
          <Download className="size-3.5" />
          Download all data
        </Button>
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          className="h-9 w-full justify-start px-2 text-xs text-muted-foreground hover:text-foreground sm:h-7"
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
          RenderCV Core (MIT)
        </Button>
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          className="h-9 w-full justify-start px-2 text-xs text-muted-foreground hover:text-foreground sm:h-7"
          render={
            <a
              href="https://rendercv.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Official RenderCV website (rendercv.com)"
            />
          }
        >
          <ExternalLink className="size-3.5" />
          Built for rendercv.com
        </Button>
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          className="h-9 w-full justify-start px-2 text-xs text-muted-foreground hover:text-foreground sm:h-7"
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
          Made by Meinard
        </Button>
      </div>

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
    </aside>
  );
};
