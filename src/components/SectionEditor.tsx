import React, { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from "lucide-react";
import {
  ENTRY_TYPE_OPTIONS,
  createDefaultEntry,
  detectEntryType,
  formatSectionTitle,
  type EntryType,
} from "../utils/sectionTypes";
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
import { ButtonGroup } from "@/components/ui/button-group";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface SectionEditorProps {
  sections: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}

function parseLines(value: string): string[] {
  return value.split("\n").filter((l) => l.trim() !== "");
}

function str(val: unknown): string {
  return typeof val === "string" || typeof val === "number" ? String(val) : "";
}

function strList(val: unknown): string[] {
  return Array.isArray(val) ? val.map((item) => str(item)) : [];
}

function getEntryTypeField(type: "bullet" | "numbered" | "reversed_numbered"): string {
  if (type === "numbered") return "number";
  if (type === "reversed_numbered") return "reversed_number";
  return "bullet";
}

function getEntrySummary(type: EntryType, item: unknown, idx: number): string {
  const fallback = `Entry ${idx + 1}`;
  if (type === "text") {
    const text = str(item).trim();
    if (!text) return fallback;
    return text.length > 48 ? `${text.slice(0, 48)}...` : text;
  }

  const obj = item && typeof item === "object" ? (item as Record<string, unknown>) : {};

  if (type === "bullet" || type === "numbered" || type === "reversed_numbered") {
    const text = str(obj[getEntryTypeField(type)]).trim();
    if (!text) return fallback;
    return text.length > 48 ? `${text.slice(0, 48)}...` : text;
  }

  if (type === "one_line") {
    const label = str(obj.label).trim();
    const details = str(obj.details).trim();
    if (label && details) return `${label}: ${details}`;
    return label || details || fallback;
  }

  if (type === "publication") {
    return str(obj.title).trim() || fallback;
  }

  if (type === "experience") {
    const company = str(obj.company).trim();
    const position = str(obj.position).trim();
    if (company && position) return `${position} — ${company}`;
    return company || position || fallback;
  }

  if (type === "education") {
    const institution = str(obj.institution).trim();
    const degree = str(obj.degree).trim();
    const area = str(obj.area).trim();
    const suffix = [degree, area].filter(Boolean).join(" in ");
    if (institution && suffix) return `${institution} — ${suffix}`;
    return institution || suffix || fallback;
  }

  return str(obj.name).trim() || fallback;
}

export const SectionEditor: React.FC<SectionEditorProps> = ({ sections, onChange }) => {
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<EntryType>("normal");
  const [openSections, setOpenSections] = useState<string[]>(() => Object.keys(sections));
  const [openEntries, setOpenEntries] = useState<Record<string, string[]>>({});
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: "section"; key: string; title: string }
    | { kind: "entry"; key: string; items: unknown[]; idx: number; summary: string }
    | null
  >(null);
  const [dragSection, setDragSection] = useState<number | null>(null);
  const [dragOverSection, setDragOverSection] = useState<number | null>(null);
  const [dragEntry, setDragEntry] = useState<{ sectionKey: string; index: number } | null>(null);
  const [dragOverEntry, setDragOverEntry] = useState<{ sectionKey: string; index: number } | null>(
    null,
  );

  const confirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === "section") {
      deleteSection(pendingDelete.key);
    } else {
      removeEntry(pendingDelete.key, pendingDelete.items, pendingDelete.idx);
    }
    setPendingDelete(null);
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
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= entries.length) return;
    const reordered = [...entries];
    const [item] = reordered.splice(index, 1);
    reordered.splice(target, 0, item);
    onChange(Object.fromEntries(reordered));
  };

  const reorderSection = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    if (fromIndex >= entries.length || toIndex >= entries.length) return;
    const reordered = [...entries];
    const [item] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, item);
    onChange(Object.fromEntries(reordered));
  };

  const reorderEntry = (key: string, items: unknown[], fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    if (fromIndex >= items.length || toIndex >= items.length) return;
    const reordered = [...items];
    const [item] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, item);
    updateSection(key, reordered);
  };

  const addSection = () => {
    const title = newTitle.trim();
    if (!title || title in sections) return;
    onChange({ ...sections, [title]: [createDefaultEntry(newType)] });
    setOpenSections((prev) => (prev.includes(title) ? prev : [...prev, title]));
    setOpenEntries((prev) => ({ ...prev, [title]: ["0"] }));
    setNewTitle("");
  };

  const addEntry = (key: string, items: unknown[], entryType: EntryType) => {
    const nextIdx = String(items.length);
    updateSection(key, [...items, createDefaultEntry(entryType)]);
    setOpenSections((prev) => (prev.includes(key) ? prev : [...prev, key]));
    setOpenEntries((prev) => {
      const current = prev[key] ?? items.map((_, i) => String(i));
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
      const next = current
        .map(Number)
        .filter((n) => n !== idx)
        .map((n) => String(n > idx ? n - 1 : n));
      return { ...prev, [key]: next };
    });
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

  const renderEntryFields = (
    key: string,
    items: unknown[],
    type: EntryType,
    item: unknown,
    idx: number,
  ) => {
    const idPrefix = `sec-${key.replace(/[^a-zA-Z0-9_-]/g, "_")}-${idx}`;

    if (type === "text") {
      return (
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-text`}>Paragraph Text</FieldLabel>
          <Textarea
            id={`${idPrefix}-text`}
            className="min-h-16 resize-y"
            placeholder="Paragraph text (Markdown supported)"
            value={str(item)}
            onChange={(e) => {
              const next = [...items];
              next[idx] = e.target.value;
              updateSection(key, next);
            }}
          />
        </Field>
      );
    }

    const obj = item && typeof item === "object" ? (item as Record<string, unknown>) : {};

    if (type === "bullet" || type === "numbered" || type === "reversed_numbered") {
      const field = getEntryTypeField(type);
      return (
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-${field}`}>Entry Text</FieldLabel>
          <Input
            id={`${idPrefix}-${field}`}
            className="h-9"
            placeholder="Entry text"
            value={str(obj[field])}
            onChange={(e) => updateObjEntry(key, items, idx, { [field]: e.target.value })}
          />
        </Field>
      );
    }

    if (type === "one_line") {
      return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_2fr]">
          <Field>
            <FieldLabel htmlFor={`${idPrefix}-label`}>Label</FieldLabel>
            <Input
              id={`${idPrefix}-label`}
              className="h-9"
              placeholder="e.g. Languages"
              value={str(obj.label)}
              onChange={(e) => updateObjEntry(key, items, idx, { label: e.target.value })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${idPrefix}-details`}>Details</FieldLabel>
            <Input
              id={`${idPrefix}-details`}
              className="h-9"
              placeholder="e.g. Python, TypeScript"
              value={str(obj.details)}
              onChange={(e) => updateObjEntry(key, items, idx, { details: e.target.value })}
            />
          </Field>
        </div>
      );
    }

    if (type === "publication") {
      return (
        <div className="flex flex-col gap-3">
          <Field>
            <FieldLabel htmlFor={`${idPrefix}-title`}>Title</FieldLabel>
            <Input
              id={`${idPrefix}-title`}
              className="h-9"
              placeholder="Paper title"
              value={str(obj.title)}
              onChange={(e) => updateObjEntry(key, items, idx, { title: e.target.value })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${idPrefix}-authors`}>Authors</FieldLabel>
            <Input
              id={`${idPrefix}-authors`}
              className="h-9"
              placeholder="Comma-separated, wrap yours in *Name*"
              value={strList(obj.authors).join(", ")}
              onChange={(e) =>
                updateObjEntry(key, items, idx, {
                  authors: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-journal`}>Journal / Venue</FieldLabel>
              <Input
                id={`${idPrefix}-journal`}
                className="h-9"
                placeholder="Venue"
                value={str(obj.journal)}
                onChange={(e) => updateObjEntry(key, items, idx, { journal: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-date`}>Date</FieldLabel>
              <Input
                id={`${idPrefix}-date`}
                className="h-9"
                placeholder="e.g. 2024-05"
                value={str(obj.date)}
                onChange={(e) => updateObjEntry(key, items, idx, { date: e.target.value })}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-doi`}>DOI (optional)</FieldLabel>
              <Input
                id={`${idPrefix}-doi`}
                className="h-9"
                placeholder="10.xxxx/..."
                value={str(obj.doi)}
                onChange={(e) => updateObjEntry(key, items, idx, { doi: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-url`}>URL (optional)</FieldLabel>
              <Input
                id={`${idPrefix}-url`}
                className="h-9"
                placeholder="https://..."
                value={str(obj.url)}
                onChange={(e) => updateObjEntry(key, items, idx, { url: e.target.value })}
              />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor={`${idPrefix}-summary`}>Summary (optional)</FieldLabel>
            <Textarea
              id={`${idPrefix}-summary`}
              className="min-h-14 resize-y"
              placeholder="Brief summary"
              value={str(obj.summary)}
              onChange={(e) => updateObjEntry(key, items, idx, { summary: e.target.value })}
            />
          </Field>
        </div>
      );
    }

    // Shared complex entries: experience, education, normal
    return (
      <div className="flex flex-col gap-3">
        {type === "experience" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-company`}>Company</FieldLabel>
              <Input
                id={`${idPrefix}-company`}
                className="h-9"
                placeholder="Company"
                value={str(obj.company)}
                onChange={(e) => updateObjEntry(key, items, idx, { company: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-position`}>Position</FieldLabel>
              <Input
                id={`${idPrefix}-position`}
                className="h-9"
                placeholder="Role title"
                value={str(obj.position)}
                onChange={(e) => updateObjEntry(key, items, idx, { position: e.target.value })}
              />
            </Field>
          </div>
        )}
        {type === "education" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr_1fr]">
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-institution`}>Institution</FieldLabel>
              <Input
                id={`${idPrefix}-institution`}
                className="h-9"
                placeholder="University"
                value={str(obj.institution)}
                onChange={(e) => updateObjEntry(key, items, idx, { institution: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-area`}>Area / Major</FieldLabel>
              <Input
                id={`${idPrefix}-area`}
                className="h-9"
                placeholder="Major"
                value={str(obj.area)}
                onChange={(e) => updateObjEntry(key, items, idx, { area: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-degree`}>Degree</FieldLabel>
              <Input
                id={`${idPrefix}-degree`}
                className="h-9"
                placeholder="BS / MS"
                value={str(obj.degree)}
                onChange={(e) => updateObjEntry(key, items, idx, { degree: e.target.value })}
              />
            </Field>
          </div>
        )}
        {type === "normal" && (
          <Field>
            <FieldLabel htmlFor={`${idPrefix}-name`}>Name / Title</FieldLabel>
            <Input
              id={`${idPrefix}-name`}
              className="h-9"
              placeholder="Project or award name"
              value={str(obj.name)}
              onChange={(e) => updateObjEntry(key, items, idx, { name: e.target.value })}
            />
          </Field>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor={`${idPrefix}-date`}>Date</FieldLabel>
            <Input
              id={`${idPrefix}-date`}
              className="h-9"
              placeholder="e.g. 2023-01 to Present"
              value={str(obj.date)}
              onChange={(e) => updateObjEntry(key, items, idx, { date: e.target.value })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${idPrefix}-location`}>Location (optional)</FieldLabel>
            <Input
              id={`${idPrefix}-location`}
              className="h-9"
              placeholder="City, Country"
              value={str(obj.location)}
              onChange={(e) => updateObjEntry(key, items, idx, { location: e.target.value })}
            />
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor={`${idPrefix}-start-date`}>Start Date (optional)</FieldLabel>
            <Input
              id={`${idPrefix}-start-date`}
              className="h-9"
              placeholder="YYYY-MM"
              value={str(obj.start_date)}
              onChange={(e) => updateObjEntry(key, items, idx, { start_date: e.target.value })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${idPrefix}-end-date`}>End Date (optional)</FieldLabel>
            <Input
              id={`${idPrefix}-end-date`}
              className="h-9"
              placeholder="YYYY-MM or present"
              value={str(obj.end_date)}
              onChange={(e) => updateObjEntry(key, items, idx, { end_date: e.target.value })}
            />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-summary`}>Summary (optional)</FieldLabel>
          <Input
            id={`${idPrefix}-summary`}
            className="h-9"
            placeholder="Short summary"
            value={str(obj.summary)}
            onChange={(e) => updateObjEntry(key, items, idx, { summary: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-highlights`}>Bullet Points (one per line)</FieldLabel>
          <Textarea
            id={`${idPrefix}-highlights`}
            className="min-h-18 resize-y"
            placeholder="Key achievements, one per line"
            value={strList(obj.highlights).join("\n")}
            onChange={(e) =>
              updateObjEntry(key, items, idx, { highlights: parseLines(e.target.value) })
            }
          />
        </Field>
      </div>
    );
  };

  const canAddSection = Boolean(newTitle.trim()) && !(newTitle.trim() in sections);

  return (
    <div className="flex flex-col gap-3">
      <Accordion
        multiple
        value={openSections}
        onValueChange={(next) => setOpenSections(next)}
        className="gap-3"
      >
        {entries.map(([key, rawItems], sectionIdx) => {
          const items = Array.isArray(rawItems) ? rawItems : [];
          const entryType = detectEntryType(items);
          const sectionOpenEntries = openEntries[key] ?? items.map((_, i) => String(i));
          const title = formatSectionTitle(key);

          const isSectionDropTarget =
            dragSection !== null && dragOverSection === sectionIdx && dragSection !== sectionIdx;

          return (
            <Card
              key={key}
              data-section-key={key}
              size="sm"
              draggable
              onDragStart={(e) => {
                if (dragEntry !== null) return;
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", `section:${sectionIdx}`);
                setDragSection(sectionIdx);
              }}
              onDragOver={(e) => {
                if (dragSection === null) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (dragOverSection !== sectionIdx) {
                  setDragOverSection(sectionIdx);
                }
              }}
              onDrop={(e) => {
                if (dragSection === null) return;
                e.preventDefault();
                reorderSection(dragSection, sectionIdx);
                setDragSection(null);
                setDragOverSection(null);
              }}
              onDragEnd={() => {
                setDragSection(null);
                setDragOverSection(null);
              }}
              className={`gap-0 py-0 ring-border transition-shadow ${
                isSectionDropTarget ? "ring-2 ring-primary/60" : ""
              } ${dragSection === sectionIdx ? "opacity-60" : ""}`}
            >
              <AccordionItem value={key} className="not-last:border-b-0">
                <div className="flex items-center gap-1.5 px-3 py-1.5 sm:gap-2">
                  <GripVertical
                    aria-hidden="true"
                    className="size-4 shrink-0 cursor-grab text-muted-foreground/60 active:cursor-grabbing"
                  />
                  <AccordionTrigger className="min-w-0 flex-1 items-center gap-2 py-1.5 hover:no-underline">
                    <span className="truncate text-sm font-semibold text-foreground">{title}</span>
                    <Badge variant="secondary" className="hidden font-normal sm:inline-flex">
                      {entryType}
                    </Badge>
                    <Badge variant="outline" className="text-[11px] font-normal tabular-nums">
                      {items.length}
                    </Badge>
                  </AccordionTrigger>

                  <ButtonGroup aria-label={`${title} section actions`} className="shrink-0">
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            className="size-8 sm:size-7"
                            disabled={sectionIdx === 0}
                            onClick={() => moveSection(sectionIdx, -1)}
                            aria-label={`Move ${title} section up`}
                          >
                            <ArrowUp className="size-3.5 text-muted-foreground" />
                          </Button>
                        }
                      />
                      <TooltipContent>Move section up</TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            className="size-8 sm:size-7"
                            disabled={sectionIdx === entries.length - 1}
                            onClick={() => moveSection(sectionIdx, 1)}
                            aria-label={`Move ${title} section down`}
                          >
                            <ArrowDown className="size-3.5 text-muted-foreground" />
                          </Button>
                        }
                      />
                      <TooltipContent>Move section down</TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 min-w-8 gap-1 px-2 text-xs text-primary hover:text-primary sm:h-7"
                            onClick={() => addEntry(key, items, entryType)}
                            aria-label={`Add entry to ${title}`}
                          >
                            <Plus className="size-3.5" />
                            <span className="hidden sm:inline">Add</span>
                          </Button>
                        }
                      />
                      <TooltipContent>Add entry</TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive sm:size-7"
                            onClick={() => setPendingDelete({ kind: "section", key, title })}
                            aria-label={`Delete ${title} section`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        }
                      />
                      <TooltipContent>Delete section</TooltipContent>
                    </Tooltip>
                  </ButtonGroup>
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
                        className="h-8 gap-1 text-xs"
                        onClick={() => addEntry(key, items, entryType)}
                      >
                        <Plus className="size-3.5" /> Add entry
                      </Button>
                    </div>
                  ) : (
                    <Accordion
                      multiple
                      value={sectionOpenEntries}
                      onValueChange={(next) => setOpenEntries((prev) => ({ ...prev, [key]: next }))}
                      className="gap-2"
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
                              e.stopPropagation();
                              e.dataTransfer.effectAllowed = "move";
                              e.dataTransfer.setData("text/plain", `entry:${key}:${idx}`);
                              setDragEntry({ sectionKey: key, index: idx });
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
                                setDragOverEntry({ sectionKey: key, index: idx });
                              }
                            }}
                            onDrop={(e) => {
                              if (!dragEntry || dragEntry.sectionKey !== key) return;
                              e.preventDefault();
                              e.stopPropagation();
                              reorderEntry(key, items, dragEntry.index, idx);
                              setDragEntry(null);
                              setDragOverEntry(null);
                            }}
                            onDragEnd={(e) => {
                              e.stopPropagation();
                              setDragEntry(null);
                              setDragOverEntry(null);
                            }}
                            className={`rounded-lg border bg-muted/35 not-last:border-b transition-shadow ${
                              isEntryDropTarget
                                ? "border-primary ring-1 ring-primary/60"
                                : "border-border"
                            } ${isDraggingEntry ? "opacity-60" : ""}`}
                          >
                            <div className="flex items-center gap-1.5 px-2.5 py-1">
                              <GripVertical
                                aria-hidden="true"
                                className="size-3.5 shrink-0 cursor-grab text-muted-foreground/60 active:cursor-grabbing"
                              />
                              <AccordionTrigger className="min-w-0 flex-1 items-center py-1.5 text-xs font-medium text-foreground hover:no-underline">
                                <span className="truncate">{summary}</span>
                              </AccordionTrigger>
                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-sm"
                                      className="size-8 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive sm:size-7"
                                      onClick={() =>
                                        setPendingDelete({
                                          kind: "entry",
                                          key,
                                          items,
                                          idx,
                                          summary,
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
                            <AccordionContent className="px-3 pt-1 pb-3">
                              {renderEntryFields(key, items, entryType, item, idx)}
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
        <CardContent className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            className="h-9 flex-1"
            aria-label="New section title"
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
            <SelectTrigger className="h-9 w-full sm:w-48" aria-label="New section entry type">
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
            className="h-9 shrink-0 gap-1.5"
            onClick={addSection}
            disabled={!canAddSection}
          >
            <Plus className="size-4" />
            Section
          </Button>
        </CardContent>
      </Card>

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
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
