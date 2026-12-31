import { str } from "@/lib/utils";
import type { EntryType } from "@/features/editor/utils/sectionTypes";

export function parseLines(value: string): string[] {
  return value.split("\n").filter((l) => l.trim() !== "");
}

export function strList(val: unknown): string[] {
  return Array.isArray(val) ? val.map((item) => str(item)) : [];
}

export function getEntryTypeField(type: "bullet" | "numbered" | "reversed_numbered"): string {
  if (type === "numbered") return "number";
  if (type === "reversed_numbered") return "reversed_number";
  return "bullet";
}

export function getEntrySummary(type: EntryType, item: unknown, idx: number): string {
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

export const UNSAFE_SECTION_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function validateSectionRename(
  nextKey: string,
  currentKey: string,
  existingKeys: string[],
): string | null {
  const trimmed = nextKey.trim();
  if (!trimmed) return "Section name cannot be empty.";
  if (UNSAFE_SECTION_KEYS.has(trimmed)) return "That section name is reserved.";
  if (trimmed !== currentKey && existingKeys.includes(trimmed)) {
    return "A section with that name already exists.";
  }
  return null;
}

export function renameRecordKey<T>(
  record: Record<string, T>,
  oldKey: string,
  newKey: string,
): Record<string, T> {
  if (oldKey === newKey || !Object.hasOwn(record, oldKey) || UNSAFE_SECTION_KEYS.has(newKey)) {
    return record;
  }
  return Object.fromEntries(
    Object.entries(record).map(([key, value]) => [key === oldKey ? newKey : key, value]),
  );
}

export function cloneEntry<T>(item: T): T {
  return structuredClone(item);
}

export function remapOpenEntriesOnReorder(
  open: string[],
  fromIndex: number,
  toIndex: number,
): string[] {
  if (fromIndex === toIndex) return open;
  return open.map((value) => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0) return value;
    if (n === fromIndex) return String(toIndex);
    if (fromIndex < toIndex && n > fromIndex && n <= toIndex) return String(n - 1);
    if (fromIndex > toIndex && n >= toIndex && n < fromIndex) return String(n + 1);
    return value;
  });
}

export function remapOpenEntriesOnRemove(open: string[], removedIdx: number): string[] {
  return open.flatMap((value) => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0) return [value];
    if (n === removedIdx) return [];
    return [String(n > removedIdx ? n - 1 : n)];
  });
}

export function remapOpenEntriesOnDuplicate(open: string[], sourceIdx: number): string[] {
  const insertedIdx = String(sourceIdx + 1);
  const shifted = open.map((value) => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0) return value;
    return String(n > sourceIdx ? n + 1 : n);
  });
  return shifted.includes(insertedIdx) ? shifted : [...shifted, insertedIdx];
}
