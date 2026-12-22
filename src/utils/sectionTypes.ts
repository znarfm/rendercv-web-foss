export type EntryType =
  | "experience"
  | "education"
  | "publication"
  | "normal"
  | "one_line"
  | "bullet"
  | "numbered"
  | "reversed_numbered"
  | "text";

export interface EntryTypeOption {
  value: EntryType;
  label: string;
}

export const ENTRY_TYPE_OPTIONS: EntryTypeOption[] = [
  { value: "experience", label: "Experience" },
  { value: "education", label: "Education" },
  { value: "normal", label: "Normal (Projects / Awards)" },
  { value: "publication", label: "Publication" },
  { value: "one_line", label: "One-line (Skills)" },
  { value: "bullet", label: "Bullet list" },
  { value: "numbered", label: "Numbered list" },
  { value: "reversed_numbered", label: "Reversed numbered" },
  { value: "text", label: "Text paragraph" },
];

export function detectEntryType(entries: unknown[]): EntryType {
  if (!Array.isArray(entries) || entries.length === 0) return "text";
  const first = entries[0];
  if (typeof first === "string") return "text";
  if (!first || typeof first !== "object") return "text";
  const obj = first as Record<string, unknown>;
  if ("company" in obj || "position" in obj) return "experience";
  if ("institution" in obj || "degree" in obj || "area" in obj) return "education";
  if ("title" in obj && "authors" in obj) return "publication";
  if ("label" in obj && "details" in obj) return "one_line";
  if ("bullet" in obj) return "bullet";
  if ("reversed_number" in obj) return "reversed_numbered";
  if ("number" in obj) return "numbered";
  if ("name" in obj) return "normal";
  return "text";
}

export function createDefaultEntry(type: EntryType): unknown {
  switch (type) {
    case "experience":
      return {
        company: "Company Name",
        position: "Role Title",
        date: "2024 - Present",
        highlights: ["Key achievement"],
      };
    case "education":
      return {
        institution: "University Name",
        area: "Computer Science",
        degree: "BS",
        date: "2020 - 2024",
        highlights: [],
      };
    case "publication":
      return {
        title: "Paper Title",
        authors: ["Your Name"],
        journal: "",
        date: "2024",
      };
    case "normal":
      return {
        name: "Project Name",
        date: "2024",
        summary: "",
        highlights: [],
      };
    case "one_line":
      return { label: "Category", details: "Item 1, Item 2" };
    case "bullet":
      return { bullet: "Achievement or honor" };
    case "numbered":
      return { number: "Numbered item" };
    case "reversed_numbered":
      return { reversed_number: "Item" };
    case "text":
      return "Paragraph text.";
  }
}

export function formatSectionTitle(key: string): string {
  if (/[A-Z\s]/.test(key)) return key;
  return key
    .split("_")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
