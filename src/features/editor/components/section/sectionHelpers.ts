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
