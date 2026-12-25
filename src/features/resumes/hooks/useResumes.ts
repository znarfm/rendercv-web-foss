import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import {
  type ResumeRecord,
  loadStoredResumes,
  saveStoredResumes,
  getStoredActiveId,
  setStoredActiveId,
  createResumeRecord,
  duplicateResumeRecord,
  renameResumeRecord,
  deleteResumeRecord,
} from "@/features/resumes/storage/cvStorage";
import { getInitialCvYaml } from "@/features/preview/services/cvRenderer";
import { STARTER_TEMPLATE_YAML } from "@/config/options";

function initResumesState(): { resumes: ResumeRecord[]; activeId: string; isFresh: boolean } {
  const stored = loadStoredResumes();
  if (stored.length > 0) {
    const storedActive = getStoredActiveId();
    const active = stored.find((r) => r.id === storedActive) || stored[0];
    return { resumes: stored, activeId: active.id, isFresh: false };
  }

  const initialRecord = createResumeRecord("My Resume", getInitialCvYaml());
  return { resumes: [initialRecord], activeId: initialRecord.id, isFresh: true };
}

const STORAGE_DEBOUNCE_MS = 250;

export function useResumes() {
  const [initial] = useState(initResumesState);
  const [resumes, setResumes] = useState<ResumeRecord[]>(initial.resumes);
  const [activeResumeId, setActiveResumeId] = useState<string>(initial.activeId);
  const pendingSaveRef = useRef<ResumeRecord[] | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const flushSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (pendingSaveRef.current) {
      saveStoredResumes(pendingSaveRef.current);
      pendingSaveRef.current = null;
    }
  }, []);

  const scheduleSave = useCallback((nextResumes: ResumeRecord[]) => {
    pendingSaveRef.current = nextResumes;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      if (pendingSaveRef.current) {
        saveStoredResumes(pendingSaveRef.current);
        pendingSaveRef.current = null;
      }
    }, STORAGE_DEBOUNCE_MS);
  }, []);

  useEffect(() => {
    if (initial.isFresh) {
      saveStoredResumes(initial.resumes);
      setStoredActiveId(initial.activeId);
    }
  }, [initial]);

  useEffect(() => {
    window.addEventListener("pagehide", flushSave);
    window.addEventListener("beforeunload", flushSave);
    return () => {
      window.removeEventListener("pagehide", flushSave);
      window.removeEventListener("beforeunload", flushSave);
      flushSave();
    };
  }, [flushSave]);

  const commit = useCallback((nextResumes: ResumeRecord[], nextActiveId?: string) => {
    setResumes(nextResumes);
    pendingSaveRef.current = null;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    saveStoredResumes(nextResumes);
    if (nextActiveId !== undefined) {
      setActiveResumeId(nextActiveId);
      setStoredActiveId(nextActiveId);
    }
  }, []);

  const activeResume = useMemo(
    () => resumes.find((r) => r.id === activeResumeId) || resumes[0],
    [resumes, activeResumeId],
  );

  const selectResume = useCallback(
    (id: string) => {
      if (id === activeResumeId) return;
      if (!resumes.some((r) => r.id === id)) return;
      setActiveResumeId(id);
      setStoredActiveId(id);
    },
    [activeResumeId, resumes],
  );

  const createResume = useCallback(() => {
    const fresh = createResumeRecord("New Resume", STARTER_TEMPLATE_YAML);
    commit([...resumes, fresh], fresh.id);
  }, [resumes, commit]);

  const importResume = useCallback(
    (title: string, yaml: string) => {
      const fresh = createResumeRecord(title.trim() || "Imported Resume", yaml);
      commit([...resumes, fresh], fresh.id);
    },
    [resumes, commit],
  );

  const importResumes = useCallback(
    (items: Array<{ title: string; yaml: string }>): string[] => {
      if (items.length === 0) return [];
      const created = items.map((item) =>
        createResumeRecord(item.title.trim() || "Imported Resume", item.yaml),
      );
      commit([...resumes, ...created], created[created.length - 1].id);
      return created.map((r) => r.id);
    },
    [resumes, commit],
  );

  const duplicateResume = useCallback(
    (id: string): string => {
      const { updated, newId } = duplicateResumeRecord(resumes, id, STARTER_TEMPLATE_YAML);
      commit(updated, newId);
      return newId;
    },
    [resumes, commit],
  );

  const renameResume = useCallback(
    (id: string, newTitle: string) => {
      commit(renameResumeRecord(resumes, id, newTitle));
    },
    [resumes, commit],
  );

  const deleteResume = useCallback(
    (id: string) => {
      const { updated, nextActiveId } = deleteResumeRecord(resumes, id, STARTER_TEMPLATE_YAML);
      commit(updated, id === activeResumeId ? nextActiveId : undefined);
    },
    [resumes, activeResumeId, commit],
  );

  const updateActiveYaml = useCallback(
    (yaml: string) => {
      setResumes((prev) => {
        const next = prev.map((r) =>
          r.id === activeResumeId ? { ...r, yaml, updatedAt: new Date().toISOString() } : r,
        );
        scheduleSave(next);
        return next;
      });
    },
    [activeResumeId, scheduleSave],
  );

  return {
    resumes,
    activeResumeId,
    activeResume,
    selectResume,
    createResume,
    importResume,
    importResumes,
    duplicateResume,
    renameResume,
    deleteResume,
    updateActiveYaml,
  };
}
