import React, { useState } from "react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { str } from "@/lib/utils";
import type { EntryType } from "@/features/editor/utils/sectionTypes";
import { getEntryTypeField, parseLines, strList } from "./sectionHelpers";

interface DraftListFieldProps {
  id: string;
  placeholder: string;
  values: string[];
  separator: string;
  parse: (raw: string) => string[];
  onChange: (next: string[]) => void;
  multiline?: boolean;
}

const DraftListField: React.FC<DraftListFieldProps> = ({
  id,
  placeholder,
  values,
  separator,
  parse,
  onChange,
  multiline = false,
}) => {
  const externalKey = JSON.stringify(values);
  const [draft, setDraft] = useState<string>(() => values.join(separator));
  const [lastExternalKey, setLastExternalKey] = useState<string>(externalKey);

  if (externalKey !== lastExternalKey) {
    setLastExternalKey(externalKey);
    if (externalKey !== JSON.stringify(parse(draft))) {
      setDraft(values.join(separator));
    }
  }

  const handleChange = (raw: string) => {
    setDraft(raw);
    onChange(parse(raw));
  };

  if (multiline) {
    return (
      <Textarea
        id={id}
        className="min-h-18 resize-y"
        placeholder={placeholder}
        value={draft}
        onChange={(e) => handleChange(e.target.value)}
      />
    );
  }

  return (
    <Input
      id={id}
      className="h-9"
      placeholder={placeholder}
      value={draft}
      onChange={(e) => handleChange(e.target.value)}
    />
  );
};

function parseCommaList(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function shortHash(value: string): string {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

interface EntryFieldsProps {
  sectionKey: string;
  items: unknown[];
  type: EntryType;
  item: unknown;
  idx: number;
  onUpdateSection: (key: string, items: unknown[]) => void;
  onUpdateObjEntry: (
    key: string,
    items: unknown[],
    idx: number,
    patch: Record<string, unknown>,
  ) => void;
}

export const EntryFields: React.FC<EntryFieldsProps> = ({
  sectionKey: key,
  items,
  type,
  item,
  idx,
  onUpdateSection: updateSection,
  onUpdateObjEntry: updateObjEntry,
}) => {
  const idPrefix = `sec-${key.replace(/[^a-zA-Z0-9_-]/g, "_")}-${shortHash(key)}-${idx}`;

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
      <div className="grid grid-cols-1 gap-3 @sm:grid-cols-[1fr_2fr]">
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
          <DraftListField
            id={`${idPrefix}-authors`}
            placeholder="Comma-separated, wrap yours in *Name*"
            values={strList(obj.authors)}
            separator=", "
            parse={parseCommaList}
            onChange={(authors) => updateObjEntry(key, items, idx, { authors })}
          />
        </Field>
        <div className="grid grid-cols-1 gap-3 @sm:grid-cols-2">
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
            <FieldDescription className="text-xs">
              Examples: 2024-05, 2024-05-12, or Present
            </FieldDescription>
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-3 @sm:grid-cols-2">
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
        <div className="grid grid-cols-1 gap-3 @sm:grid-cols-2">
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
        <div className="grid grid-cols-1 gap-3 @md:grid-cols-[1.7fr_1.15fr_0.6fr]">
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
      <div className="grid grid-cols-1 gap-3 @sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-date`}>Date</FieldLabel>
          <Input
            id={`${idPrefix}-date`}
            className="h-9"
            placeholder="e.g. 2023-01 to Present"
            value={str(obj.date)}
            onChange={(e) => updateObjEntry(key, items, idx, { date: e.target.value })}
          />
          <FieldDescription className="text-xs">
            Examples: 2023-01 to Present, 2019 - 2023, Present
          </FieldDescription>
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
      <div className="grid grid-cols-1 gap-3 @sm:grid-cols-2">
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
        <DraftListField
          id={`${idPrefix}-highlights`}
          placeholder="Key achievements, one per line"
          values={strList(obj.highlights)}
          separator="\n"
          parse={parseLines}
          onChange={(highlights) => updateObjEntry(key, items, idx, { highlights })}
          multiline
        />
      </Field>
    </div>
  );
};
