import { STARTER_TEMPLATE_YAML } from "../config/options";

export interface ResumeRecord {
  id: string;
  title: string;
  yaml: string;
  updatedAt: string;
}

const STORAGE_KEY = "rendercv_resumes_v2";
const ACTIVE_ID_KEY = "rendercv_active_id_v2";

export function createResumeRecord(title: string, yaml: string): ResumeRecord {
  return {
    id: `cv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title,
    yaml,
    updatedAt: new Date().toISOString(),
  };
}

export function duplicateResumeRecord(
  resumes: ResumeRecord[],
  id: string,
): { updated: ResumeRecord[]; newId: string } {
  const target = resumes.find((r) => r.id === id);
  const newRecord = createResumeRecord(
    target ? `${target.title} (Copy)` : "New Resume",
    target ? target.yaml : STARTER_TEMPLATE_YAML,
  );

  return {
    updated: [...resumes, newRecord],
    newId: newRecord.id,
  };
}

export function renameResumeRecord(
  resumes: ResumeRecord[],
  id: string,
  newTitle: string,
): ResumeRecord[] {
  return resumes.map((r) =>
    r.id === id
      ? { ...r, title: newTitle.trim() || "Untitled Resume", updatedAt: new Date().toISOString() }
      : r,
  );
}

export function deleteResumeRecord(
  resumes: ResumeRecord[],
  id: string,
): { updated: ResumeRecord[]; nextActiveId: string } {
  const filtered = resumes.filter((r) => r.id !== id);

  if (filtered.length === 0) {
    const fresh = createResumeRecord("My Resume", STARTER_TEMPLATE_YAML);
    return {
      updated: [fresh],
      nextActiveId: fresh.id,
    };
  }

  return {
    updated: filtered,
    nextActiveId: filtered[0].id,
  };
}

export function loadStoredResumes(): ResumeRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error("Failed to parse stored resumes:", e);
  }
  return [];
}

export function saveStoredResumes(resumes: ResumeRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(resumes));
  } catch (e) {
    console.error("Failed to save resumes:", e);
  }
}

export function getStoredActiveId(): string | null {
  return localStorage.getItem(ACTIVE_ID_KEY);
}

export function setStoredActiveId(id: string): void {
  localStorage.setItem(ACTIVE_ID_KEY, id);
}
