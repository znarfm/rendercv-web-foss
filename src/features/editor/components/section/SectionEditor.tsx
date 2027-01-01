import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  GripVertical,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  ENTRY_TYPE_OPTIONS,
  createDefaultEntry,
  detectEntryType,
  formatSectionTitle,
  type EntryType,
} from "@/features/editor/utils/sectionTypes";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EntryFields } from "./EntryFields";
import {
  cloneEntry,
  getEntrySummary,
  remapOpenEntriesOnDuplicate,
  remapOpenEntriesOnRemove,
  remapOpenEntriesOnReorder,
  renameRecordKey,
  UNSAFE_SECTION_KEYS,
  validateSectionRename,
} from "./sectionHelpers";

interface SectionEditorProps {
  sections: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  openSections?: string[] | null;
  onOpenSectionsChange?: (updater: (prev: string[]) => string[]) => void;
  openEntries?: Record<string, string[]>;
  onOpenEntriesChange?: (
    updater: (prev: Record<string, string[]>) => Record<string, string[]>,
  ) => void;
}

type DragHandleTarget =
  | { kind: "section"; index: number }
  | { kind: "entry"; sectionKey: string; index: number }
  | null;

function getDefaultOpenEntryIds(items: unknown[]): string[] {
  return items.length > 0 ? ["0"] : [];
}

export const SectionEditor: React.FC<SectionEditorProps> = ({
  sections,
  onChange,
  openSections: controlledOpenSections,
  onOpenSectionsChange,
  openEntries: controlledOpenEntries,
  onOpenEntriesChange,
}) => {
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<EntryType>("normal");
  const [localOpenSections, setLocalOpenSections] = useState<string[]>(() => {
    const keys = Object.keys(sections);
    return keys.length > 0 ? [keys[0]] : [];
  });
  const [localOpenEntries, setLocalOpenEntries] = useState<Record<string, string[]>>({});
  const openSections =
    controlledOpenSections !== undefined
      ? (controlledOpenSections ??
        (Object.keys(sections).length > 0 ? [Object.keys(sections)[0]] : []))
      : localOpenSections;
  const openEntries = controlledOpenEntries ?? localOpenEntries;
  const setOpenSections = (updater: string[] | ((prev: string[]) => string[])) => {
    const fn = typeof updater === "function" ? updater : () => updater;
    if (onOpenSectionsChange) {
      onOpenSectionsChange(fn);
    } else {
      setLocalOpenSections(fn);
    }
  };
  const setOpenEntries = (
    updater:
      | Record<string, string[]>
      | ((prev: Record<string, string[]>) => Record<string, string[]>),
  ) => {
    const fn = typeof updater === "function" ? updater : () => updater;
    if (onOpenEntriesChange) {
      onOpenEntriesChange(fn);
    } else {
      setLocalOpenEntries(fn);
    }
  };
  type DeleteTarget =
    | { kind: "section"; key: string; title: string }
    | { kind: "entry"; key: string; items: unknown[]; idx: number; summary: string };

  type SectionInteraction =
    | { mode: "idle" }
    | { mode: "renaming"; key: string; value: string; error: string | null }
    | { mode: "drag-section"; from: number; over: number | null }
    | {
        mode: "drag-entry";
        sectionKey: string;
        from: number;
        over: { sectionKey: string; index: number } | null;
      }
    | { mode: "confirm-delete"; target: DeleteTarget };

  const [interaction, setInteraction] = useState<SectionInteraction>({ mode: "idle" });
  const [announcement, setAnnouncement] = useState("");
  const dragHandleTargetRef = useRef<DragHandleTarget>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const sectionActionsTriggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const sectionAddEntryRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const entryRemoveRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const newSectionInputRef = useRef<HTMLInputElement | null>(null);
  const pendingFocusRef = useRef<
    | { type: "section-trigger"; key: string }
    | { type: "section-add"; key: string }
    | { type: "entry-remove"; key: string; idx: number }
    | { type: "new-section" }
    | null
  >(null);

  const renamingKey = interaction.mode === "renaming" ? interaction.key : null;
  const renameValue = interaction.mode === "renaming" ? interaction.value : "";
  const renameError = interaction.mode === "renaming" ? interaction.error : null;
  const pendingDelete = interaction.mode === "confirm-delete" ? interaction.target : null;
  const dragSection = interaction.mode === "drag-section" ? interaction.from : null;
  const dragOverSection = interaction.mode === "drag-section" ? interaction.over : null;
  const dragEntry =
    interaction.mode === "drag-entry"
      ? { sectionKey: interaction.sectionKey, index: interaction.from }
      : null;
  const dragOverEntry = interaction.mode === "drag-entry" ? interaction.over : null;

  useEffect(() => {
    if (renamingKey !== null) {
      renameInputRef.current?.focus();
    }
  }, [renamingKey]);

  useEffect(() => {
    const clearDragHandle = () => {
      dragHandleTargetRef.current = null;
    };
    window.addEventListener("blur", clearDragHandle);
    return () => window.removeEventListener("blur", clearDragHandle);
  }, []);

  useEffect(() => {
    if (interaction.mode !== "idle" || !pendingFocusRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    window.requestAnimationFrame(() => {
      if (target.type === "section-trigger") {
        sectionActionsTriggerRefs.current.get(target.key)?.focus();
      } else if (target.type === "section-add") {
        sectionAddEntryRefs.current.get(target.key)?.focus();
      } else if (target.type === "entry-remove") {
        entryRemoveRefs.current.get(`${target.key}:${target.idx}`)?.focus();
      } else {
        newSectionInputRef.current?.focus();
      }
    });
  }, [interaction.mode, sections]);

  const confirmDelete = () => {
    if (interaction.mode !== "confirm-delete") return;
    const target = interaction.target;
    if (target.kind === "section") {
      const idx = entries.findIndex(([k]) => k === target.key);
      const nextEntry = idx >= 0 ? (entries[idx + 1] ?? entries[idx - 1]) : undefined;
      pendingFocusRef.current = nextEntry
        ? { type: "section-trigger", key: nextEntry[0] }
        : { type: "new-section" };
      deleteSection(target.key);
    } else {
      const remaining = target.items.length - 1;
      pendingFocusRef.current =
        remaining > 0
          ? { type: "entry-remove", key: target.key, idx: Math.min(target.idx, remaining - 1) }
          : { type: "section-add", key: target.key };
      removeEntry(target.key, target.items, target.idx);
    }
    setInteraction({ mode: "idle" });
  };

  const entries = Object.entries(sections);

  const updateSection = (key: string, items: unknown[]) => {
    onChange({ ...sections, [key]: items });
  };

  const deleteSection = (key: string) => {
    const next = { ...sections };
    delete next[key];
    onChange(next);
    setOpenSections((prev) => prev.filter((k) => k !== key));
    setOpenEntries((prev) => {
      if (!(key in prev)) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    setAnnouncement(`Deleted section ${formatSectionTitle(key)}.`);
    if (renamingKey === key) setInteraction({ mode: "idle" });
  };

  const startRename = (key: string) => {
    setInteraction({ mode: "renaming", key, value: key, error: null });
  };

  const cancelRename = () => {
    if (interaction.mode === "renaming") {
      pendingFocusRef.current = { type: "section-trigger", key: interaction.key };
    }
    setInteraction({ mode: "idle" });
  };

  const commitRename = () => {
    if (interaction.mode !== "renaming") return;
    const { key, value } = interaction;
    const trimmed = value.trim();
    if (trimmed === key) {
      pendingFocusRef.current = { type: "section-trigger", key };
      setInteraction({ mode: "idle" });
      return;
    }
    const error = validateSectionRename(trimmed, key, Object.keys(sections));
    if (error) {
      setInteraction({ mode: "renaming", key, value, error });
      return;
    }
    onChange(renameRecordKey(sections, key, trimmed));
    setOpenSections((prev) => prev.map((k) => (k === key ? trimmed : k)));
    setOpenEntries((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      next[trimmed] = next[key];
      delete next[key];
      return next;
    });
    pendingFocusRef.current = { type: "section-trigger", key: trimmed };
    setAnnouncement(
      `Renamed section ${formatSectionTitle(key)} to ${formatSectionTitle(trimmed)}.`,
    );
    setInteraction({ mode: "idle" });
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= entries.length) return;
    const reordered = [...entries];
    const [item] = reordered.splice(index, 1);
    reordered.splice(target, 0, item);
    onChange(Object.fromEntries(reordered));
    setAnnouncement(
      `Moved section ${formatSectionTitle(item[0])} to position ${target + 1} of ${entries.length}.`,
    );
  };

  const reorderSection = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    if (fromIndex >= entries.length || toIndex >= entries.length) return;
    const reordered = [...entries];
    const [item] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, item);
    onChange(Object.fromEntries(reordered));
    setAnnouncement(
      `Moved section ${formatSectionTitle(item[0])} to position ${toIndex + 1} of ${entries.length}.`,
    );
  };

  const reorderEntry = (key: string, items: unknown[], fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    if (fromIndex >= items.length || toIndex >= items.length) return;
    const reordered = [...items];
    const [item] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, item);
    updateSection(key, reordered);
    setOpenEntries((prev) => {
      const current = prev[key] ?? getDefaultOpenEntryIds(items);
      return { ...prev, [key]: remapOpenEntriesOnReorder(current, fromIndex, toIndex) };
    });
    setAnnouncement(
      `Moved entry to position ${toIndex + 1} of ${items.length} in ${formatSectionTitle(key)}.`,
    );
  };

  const moveEntry = (key: string, items: unknown[], index: number, delta: -1 | 1) => {
    reorderEntry(key, items, index, index + delta);
  };

  const duplicateEntry = (key: string, items: unknown[], idx: number) => {
    const next = [...items];
    next.splice(idx + 1, 0, cloneEntry(items[idx]));
    updateSection(key, next);
    setOpenEntries((prev) => {
      const current = prev[key] ?? getDefaultOpenEntryIds(items);
      return { ...prev, [key]: remapOpenEntriesOnDuplicate(current, idx) };
    });
    setAnnouncement(`Duplicated entry in ${formatSectionTitle(key)}. Now ${next.length} entries.`);
  };

  const addSection = () => {
    const title = newTitle.trim();
    if (!title || Object.hasOwn(sections, title) || UNSAFE_SECTION_KEYS.has(title)) return;
    onChange({ ...sections, [title]: [createDefaultEntry(newType)] });
    setOpenSections((prev) => (prev.includes(title) ? prev : [...prev, title]));
    setOpenEntries((prev) => ({ ...prev, [title]: ["0"] }));
    setNewTitle("");
    setAnnouncement(`Added section ${formatSectionTitle(title)}.`);
  };

  const addEntry = (key: string, items: unknown[], entryType: EntryType) => {
    const nextIdx = String(items.length);
    updateSection(key, [...items, createDefaultEntry(entryType)]);
    setOpenSections((prev) => (prev.includes(key) ? prev : [...prev, key]));
    setOpenEntries((prev) => {
      const current = prev[key] ?? getDefaultOpenEntryIds(items);
      return { ...prev, [key]: [...current, nextIdx] };
    });
  };

  const removeEntry = (key: string, items: unknown[], idx: number) => {
    updateSection(
      key,
      items.filter((_, i) => i !== idx),
    );
    setOpenEntries((prev) => {
      const current = prev[key];
      if (!current) return prev;
      return { ...prev, [key]: remapOpenEntriesOnRemove(current, idx) };
    });
    setAnnouncement(
      `Removed entry from ${formatSectionTitle(key)}. Now ${items.length - 1} entries.`,
    );
  };

  const updateObjEntry = (
    key: string,
    items: unknown[],
    idx: number,
    patch: Record<string, unknown>,
  ) => {
    const next = [...items];
    const current =
      next[idx] && typeof next[idx] === "object" ? (next[idx] as Record<string, unknown>) : {};
    next[idx] = { ...current, ...patch };
    updateSection(key, next);
  };

  const trimmedNewTitle = newTitle.trim();
  const newSectionError =
    trimmedNewTitle && UNSAFE_SECTION_KEYS.has(trimmedNewTitle)
      ? `“${trimmedNewTitle}” is a reserved section name.`
      : trimmedNewTitle && Object.hasOwn(sections, trimmedNewTitle)
        ? `A section named “${trimmedNewTitle}” already exists.`
        : null;
  const canAddSection = Boolean(trimmedNewTitle) && !newSectionError;
  const draggingSectionKey = dragSection !== null ? entries[dragSection]?.[0] : undefined;
  const effectiveOpenSections =
    draggingSectionKey !== undefined
      ? openSections.filter((k) => k !== draggingSectionKey)
      : openSections;

  return (
    <div className="flex flex-col gap-3">
      <output aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </output>
      {entries.length > 0 && (
        <nav aria-label="CV section outline" className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Jump to
          </span>
          {entries.map(([key, rawItems]) => {
            const count = Array.isArray(rawItems) ? rawItems.length : 0;
            const isOpen = openSections.includes(key);
            return (
              <Button
                key={key}
                type="button"
                variant="outline"
                size="xs"
                aria-pressed={isOpen}
                className="h-8 gap-1.5 border-tab-cv-border bg-tab-cv-subtle px-2 text-[11px] text-tab-cv hover:bg-tab-cv-subtle hover:text-tab-cv lg:h-7"
                onClick={() => {
                  setOpenSections((prev) => (prev.includes(key) ? prev : [...prev, key]));
                  window.requestAnimationFrame(() => {
                    document
                      .querySelector<HTMLElement>(`[data-section-key="${CSS.escape(key)}"]`)
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  });
                }}
              >
                {formatSectionTitle(key)}
                <span className="text-[11px] opacity-70 tabular-nums">{count}</span>
              </Button>
            );
          })}
        </nav>
      )}
      <Accordion
        multiple
        value={effectiveOpenSections}
        onValueChange={(next) => {
          if (dragSection !== null) return;
          setOpenSections(next);
        }}
        className="gap-3"
      >
        {entries.map(([key, rawItems], sectionIdx) => {
          const items = Array.isArray(rawItems) ? rawItems : [];
          const entryType = detectEntryType(items);
          const sectionOpenEntries = openEntries[key] ?? getDefaultOpenEntryIds(items);
          const effectiveSectionOpenEntries =
            dragEntry !== null && dragEntry.sectionKey === key
              ? sectionOpenEntries.filter((entryIdx) => entryIdx !== String(dragEntry.index))
              : sectionOpenEntries;
          const title = formatSectionTitle(key);
          const isRenaming = renamingKey === key;

          const isSectionDropTarget =
            dragSection !== null && dragOverSection === sectionIdx && dragSection !== sectionIdx;

          return (
            <Card
              key={key}
              data-section-key={key}
              size="sm"
              draggable
              onDragStart={(e) => {
                const handle = dragHandleTargetRef.current;
                if (
                  dragEntry !== null ||
                  !handle ||
                  handle.kind !== "section" ||
                  handle.index !== sectionIdx
                ) {
                  e.preventDefault();
                  return;
                }
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", `section:${sectionIdx}`);
                const previewEl = e.currentTarget.querySelector<HTMLElement>(
                  '[data-drag-preview="section"]',
                );
                if (previewEl) {
                  const rect = previewEl.getBoundingClientRect();
                  e.dataTransfer.setDragImage(
                    previewEl,
                    e.clientX - rect.left,
                    e.clientY - rect.top,
                  );
                }
                setInteraction({ mode: "drag-section", from: sectionIdx, over: null });
              }}
              onDragOver={(e) => {
                if (dragSection === null) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (dragOverSection !== sectionIdx) {
                  setInteraction({ mode: "drag-section", from: dragSection, over: sectionIdx });
                }
              }}
              onDrop={(e) => {
                if (dragSection === null) return;
                e.preventDefault();
                reorderSection(dragSection, sectionIdx);
                dragHandleTargetRef.current = null;
                setInteraction({ mode: "idle" });
              }}
              onDragEnd={() => {
                dragHandleTargetRef.current = null;
                setInteraction({ mode: "idle" });
              }}
              onPointerUp={() => {
                dragHandleTargetRef.current = null;
              }}
              onPointerCancel={() => {
                dragHandleTargetRef.current = null;
              }}
              className={`gap-0 py-0 ring-border transition-shadow ${
                isSectionDropTarget ? "ring-2 ring-primary/60" : ""
              } ${dragSection === sectionIdx ? "opacity-60" : ""}`}
            >
              <AccordionItem value={key} className="not-last:border-b-0">
                <div
                  data-drag-preview="section"
                  className="flex flex-col rounded-xl bg-card px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-1.5 @sm:gap-2">
                    <span
                      data-drag-handle="section"
                      aria-hidden="true"
                      onPointerDown={() => {
                        dragHandleTargetRef.current = { kind: "section", index: sectionIdx };
                      }}
                      className="flex shrink-0 cursor-grab items-center text-muted-foreground/60 active:cursor-grabbing pointer-coarse:hidden"
                    >
                      <GripVertical className="size-4" />
                    </span>

                    {isRenaming ? (
                      <div className="flex min-w-0 flex-1 items-center gap-1.5 py-0.5">
                        <Input
                          ref={renameInputRef}
                          className="h-9 flex-1 text-sm lg:h-8"
                          aria-label={`Rename ${title} section`}
                          aria-invalid={Boolean(renameError)}
                          aria-describedby={renameError ? `rename-error-${sectionIdx}` : undefined}
                          value={renameValue}
                          onChange={(e) => {
                            setInteraction({
                              mode: "renaming",
                              key,
                              value: e.target.value,
                              error: null,
                            });
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              commitRename();
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              cancelRename();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          className="shrink-0 text-primary hover:text-primary"
                          onClick={commitRename}
                          aria-label="Save section name"
                        >
                          <Check className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="shrink-0"
                          onClick={cancelRename}
                          aria-label="Cancel rename"
                        >
                          <X className="size-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <AccordionTrigger className="min-w-0 flex-1 items-center gap-2 py-1.5 pr-1 hover:no-underline">
                          <span className="truncate text-sm font-semibold text-foreground">
                            {title}
                          </span>
                          <Badge
                            variant="secondary"
                            className="hidden shrink-0 font-normal @md:inline-flex"
                          >
                            {entryType}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="shrink-0 border-tab-cv-border bg-tab-cv-subtle text-[11px] font-medium text-tab-cv tabular-nums"
                          >
                            {items.length}
                          </Badge>
                        </AccordionTrigger>

                        <div className="flex shrink-0 items-center gap-1">
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  ref={(el) => {
                                    if (el) {
                                      sectionAddEntryRefs.current.set(key, el);
                                    } else {
                                      sectionAddEntryRefs.current.delete(key);
                                    }
                                  }}
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="min-w-9 gap-1 px-2 text-xs text-tab-cv hover:bg-tab-cv-subtle hover:text-tab-cv"
                                  onClick={() => addEntry(key, items, entryType)}
                                  aria-label={`Add entry to ${title}`}
                                >
                                  <Plus className="size-3.5" />
                                  <span className="hidden @sm:inline">Add</span>
                                </Button>
                              }
                            />
                            <TooltipContent>Add entry</TooltipContent>
                          </Tooltip>

                          <DropdownMenu>
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <DropdownMenuTrigger
                                    render={
                                      <Button
                                        ref={(el) => {
                                          if (el) {
                                            sectionActionsTriggerRefs.current.set(key, el);
                                          } else {
                                            sectionActionsTriggerRefs.current.delete(key);
                                          }
                                        }}
                                        type="button"
                                        variant="outline"
                                        size="icon-sm"
                                        aria-label={`More actions for ${title} section`}
                                      />
                                    }
                                  />
                                }
                              >
                                <MoreVertical className="size-3.5 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>Section actions</TooltipContent>
                            </Tooltip>
                            <DropdownMenuContent align="end" className="w-auto min-w-40">
                              <DropdownMenuItem onClick={() => startRename(key)}>
                                <Pencil className="size-3.5" />
                                Rename section
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                disabled={sectionIdx === 0}
                                onClick={() => moveSection(sectionIdx, -1)}
                              >
                                <ArrowUp className="size-3.5" />
                                Move up
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                disabled={sectionIdx === entries.length - 1}
                                onClick={() => moveSection(sectionIdx, 1)}
                              >
                                <ArrowDown className="size-3.5" />
                                Move down
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() =>
                                  setInteraction({
                                    mode: "confirm-delete",
                                    target: { kind: "section", key, title },
                                  })
                                }
                              >
                                <Trash2 className="size-3.5" />
                                Delete section
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </>
                    )}
                  </div>
                  {isRenaming && renameError && (
                    <p
                      id={`rename-error-${sectionIdx}`}
                      role="alert"
                      className="mt-1 pl-6 text-xs text-destructive"
                    >
                      {renameError}
                    </p>
                  )}
                </div>

                <AccordionContent className="px-3 pt-0 pb-3">
                  <Separator className="mb-3" />
                  {items.length === 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border bg-muted/40 px-3 py-3 text-xs text-muted-foreground">
                      <span>No entries yet.</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs"
                        onClick={() => addEntry(key, items, entryType)}
                      >
                        <Plus className="size-3.5" /> Add entry
                      </Button>
                    </div>
                  ) : (
                    <Accordion
                      multiple
                      value={effectiveSectionOpenEntries}
                      onValueChange={(next) => {
                        if (dragEntry !== null) return;
                        setOpenEntries((prev) => ({ ...prev, [key]: next }));
                      }}
                      className="gap-0"
                    >
                      {items.map((item, idx) => {
                        const summary = getEntrySummary(entryType, item, idx);
                        const isEntryDropTarget =
                          dragEntry !== null &&
                          dragEntry.sectionKey === key &&
                          dragOverEntry?.sectionKey === key &&
                          dragOverEntry.index === idx &&
                          dragEntry.index !== idx;
                        const isDraggingEntry =
                          dragEntry?.sectionKey === key && dragEntry.index === idx;
                        return (
                          <AccordionItem
                            key={idx}
                            value={String(idx)}
                            draggable
                            onDragStart={(e) => {
                              const handle = dragHandleTargetRef.current;
                              if (
                                !handle ||
                                handle.kind !== "entry" ||
                                handle.sectionKey !== key ||
                                handle.index !== idx
                              ) {
                                e.preventDefault();
                                e.stopPropagation();
                                return;
                              }
                              e.stopPropagation();
                              e.dataTransfer.effectAllowed = "move";
                              e.dataTransfer.setData("text/plain", `entry:${key}:${idx}`);
                              const previewEl = e.currentTarget.querySelector<HTMLElement>(
                                '[data-drag-preview="entry"]',
                              );
                              if (previewEl) {
                                const rect = previewEl.getBoundingClientRect();
                                e.dataTransfer.setDragImage(
                                  previewEl,
                                  e.clientX - rect.left,
                                  e.clientY - rect.top,
                                );
                              }
                              setInteraction({
                                mode: "drag-entry",
                                sectionKey: key,
                                from: idx,
                                over: null,
                              });
                            }}
                            onDragOver={(e) => {
                              if (!dragEntry || dragEntry.sectionKey !== key) return;
                              e.preventDefault();
                              e.stopPropagation();
                              e.dataTransfer.dropEffect = "move";
                              if (
                                dragOverEntry?.sectionKey !== key ||
                                dragOverEntry.index !== idx
                              ) {
                                setInteraction({
                                  mode: "drag-entry",
                                  sectionKey: key,
                                  from: dragEntry.index,
                                  over: { sectionKey: key, index: idx },
                                });
                              }
                            }}
                            onDrop={(e) => {
                              if (!dragEntry || dragEntry.sectionKey !== key) return;
                              e.preventDefault();
                              e.stopPropagation();
                              reorderEntry(key, items, dragEntry.index, idx);
                              dragHandleTargetRef.current = null;
                              setInteraction({ mode: "idle" });
                            }}
                            onDragEnd={(e) => {
                              e.stopPropagation();
                              dragHandleTargetRef.current = null;
                              setInteraction({ mode: "idle" });
                            }}
                            onPointerUp={(e) => {
                              e.stopPropagation();
                              dragHandleTargetRef.current = null;
                            }}
                            onPointerCancel={(e) => {
                              e.stopPropagation();
                              dragHandleTargetRef.current = null;
                            }}
                            className={`border-b border-border transition-colors last:border-b-0 ${
                              isEntryDropTarget
                                ? "bg-primary/5 ring-1 ring-primary/60 ring-inset"
                                : ""
                            } ${isDraggingEntry ? "opacity-60" : ""}`}
                          >
                            <div
                              data-drag-preview="entry"
                              className="flex min-w-0 items-center gap-1 px-2 py-1.5 transition-colors hover:bg-muted/40 @sm:gap-1.5"
                            >
                              <span
                                data-drag-handle="entry"
                                aria-hidden="true"
                                onPointerDown={(e) => {
                                  e.stopPropagation();
                                  dragHandleTargetRef.current = {
                                    kind: "entry",
                                    sectionKey: key,
                                    index: idx,
                                  };
                                }}
                                className="flex shrink-0 cursor-grab items-center text-muted-foreground/60 active:cursor-grabbing pointer-coarse:hidden"
                              >
                                <GripVertical className="size-3.5" />
                              </span>
                              <AccordionTrigger className="min-w-0 flex-1 items-center gap-1.5 py-1 pr-1 text-xs font-medium text-foreground hover:no-underline">
                                <span className="truncate">{summary}</span>
                              </AccordionTrigger>
                              <div className="flex shrink-0 items-center gap-0.5">
                                <Tooltip>
                                  <TooltipTrigger
                                    render={
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        className="shrink-0"
                                        disabled={idx === 0}
                                        onClick={() => moveEntry(key, items, idx, -1)}
                                        aria-label={`Move entry ${idx + 1} up in ${title}`}
                                      >
                                        <ArrowUp className="size-3.5 text-muted-foreground" />
                                      </Button>
                                    }
                                  />
                                  <TooltipContent>Move entry up</TooltipContent>
                                </Tooltip>

                                <Tooltip>
                                  <TooltipTrigger
                                    render={
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        className="shrink-0"
                                        disabled={idx === items.length - 1}
                                        onClick={() => moveEntry(key, items, idx, 1)}
                                        aria-label={`Move entry ${idx + 1} down in ${title}`}
                                      >
                                        <ArrowDown className="size-3.5 text-muted-foreground" />
                                      </Button>
                                    }
                                  />
                                  <TooltipContent>Move entry down</TooltipContent>
                                </Tooltip>

                                <Tooltip>
                                  <TooltipTrigger
                                    render={
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        className="shrink-0"
                                        onClick={() => duplicateEntry(key, items, idx)}
                                        aria-label={`Duplicate entry ${idx + 1} in ${title}`}
                                      >
                                        <Copy className="size-3.5 text-muted-foreground" />
                                      </Button>
                                    }
                                  />
                                  <TooltipContent>Duplicate entry</TooltipContent>
                                </Tooltip>

                                <Tooltip>
                                  <TooltipTrigger
                                    render={
                                      <Button
                                        ref={(el) => {
                                          const refKey = `${key}:${idx}`;
                                          if (el) {
                                            entryRemoveRefs.current.set(refKey, el);
                                          } else {
                                            entryRemoveRefs.current.delete(refKey);
                                          }
                                        }}
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() =>
                                          setInteraction({
                                            mode: "confirm-delete",
                                            target: {
                                              kind: "entry",
                                              key,
                                              items,
                                              idx,
                                              summary,
                                            },
                                          })
                                        }
                                        aria-label={`Remove entry ${idx + 1} from ${title}`}
                                      >
                                        <Trash2 className="size-3.5" />
                                      </Button>
                                    }
                                  />
                                  <TooltipContent>Remove entry</TooltipContent>
                                </Tooltip>
                              </div>
                            </div>
                            <AccordionContent className="px-3 pt-1 pb-3">
                              <EntryFields
                                sectionKey={key}
                                items={items}
                                type={entryType}
                                item={item}
                                idx={idx}
                                onUpdateSection={updateSection}
                                onUpdateObjEntry={updateObjEntry}
                              />
                            </AccordionContent>
                          </AccordionItem>
                        );
                      })}
                    </Accordion>
                  )}
                </AccordionContent>
              </AccordionItem>
            </Card>
          );
        })}
      </Accordion>

      {/* Add new section */}
      <Card size="sm" className="ring-border">
        <CardContent className="flex flex-col gap-2">
          <div className="flex flex-col gap-2 @lg:flex-row @lg:items-center">
            <Input
              ref={newSectionInputRef}
              className="h-9 min-w-0 flex-1"
              aria-label="New section title"
              aria-invalid={Boolean(newSectionError)}
              aria-describedby={newSectionError ? "new-section-error" : undefined}
              placeholder="New section title (e.g. projects, skills)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && canAddSection) {
                  e.preventDefault();
                  addSection();
                }
              }}
            />
            <Select
              value={newType}
              items={ENTRY_TYPE_OPTIONS}
              onValueChange={(value) => {
                if (value) setNewType(value as EntryType);
              }}
            >
              <SelectTrigger className="h-9 w-full @lg:w-48" aria-label="New section entry type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {ENTRY_TYPE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              className="h-9 shrink-0 gap-1.5 border-tab-cv-border bg-tab-cv-subtle px-3 text-xs font-semibold text-tab-cv hover:bg-tab-cv-subtle hover:text-tab-cv"
              onClick={addSection}
              disabled={!canAddSection}
            >
              <Plus className="size-4 text-tab-cv" />
              Section
            </Button>
          </div>
          {newSectionError && (
            <p id="new-section-error" role="alert" className="text-xs text-destructive">
              {newSectionError}
            </p>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setInteraction({ mode: "idle" });
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingDelete?.kind === "section" ? "Delete section?" : "Remove entry?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.kind === "section"
                ? `“${pendingDelete.title}” and all its entries will be removed from this resume.`
                : `“${pendingDelete?.summary || "This entry"}” will be removed from this section.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              {pendingDelete?.kind === "section" ? "Delete" : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
