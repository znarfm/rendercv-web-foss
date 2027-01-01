import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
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
  const resumesRef = useRef<ResumeRecord[]>(initial.resumes);
  const activeResumeIdRef = useRef<string>(initial.activeId);
  const saveErrorNotifiedRef = useRef(false);
  const pendingSaveRef = useRef<ResumeRecord[] | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    resumesRef.current = resumes;
    activeResumeIdRef.current = activeResumeId;
  }, [resumes, activeResumeId]);

  const persistResumes = useCallback((nextResumes: ResumeRecord[]) => {
    const ok = saveStoredResumes(nextResumes);
    if (!ok) {
      if (!saveErrorNotifiedRef.current) {
        saveErrorNotifiedRef.current = true;
        toast.error("Changes could not be saved locally", {
          description: "Browser storage is full or blocked. Export a backup before closing.",
          duration: Infinity,
        });
      }
    } else {
      saveErrorNotifiedRef.current = false;
    }
  }, []);

  const flushSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (pendingSaveRef.current) {
      persistResumes(pendingSaveRef.current);
      pendingSaveRef.current = null;
    }
  }, [persistResumes]);

  const scheduleSave = useCallback(
    (nextResumes: ResumeRecord[]) => {
      pendingSaveRef.current = nextResumes;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        if (pendingSaveRef.current) {
          persistResumes(pendingSaveRef.current);
          pendingSaveRef.current = null;
        }
      }, STORAGE_DEBOUNCE_MS);
    },
    [persistResumes],
  );

  useEffect(() => {
    if (initial.isFresh) {
      persistResumes(initial.resumes);
      setStoredActiveId(initial.activeId);
    }
  }, [initial, persistResumes]);

  useEffect(() => {
    window.addEventListener("pagehide", flushSave);
    window.addEventListener("beforeunload", flushSave);
    return () => {
      window.removeEventListener("pagehide", flushSave);
      window.removeEventListener("beforeunload", flushSave);
      flushSave();
    };
  }, [flushSave]);

  const commit = useCallback(
    (nextResumes: ResumeRecord[], nextActiveId?: string) => {
      resumesRef.current = nextResumes;
      setResumes(nextResumes);
      pendingSaveRef.current = null;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      persistResumes(nextResumes);
      if (nextActiveId !== undefined) {
        activeResumeIdRef.current = nextActiveId;
        setActiveResumeId(nextActiveId);
        setStoredActiveId(nextActiveId);
      }
    },
    [persistResumes],
  );

  const activeResume = useMemo(
    () => resumes.find((r) => r.id === activeResumeId) || resumes[0],
    [resumes, activeResumeId],
  );

  const selectResume = useCallback((id: string) => {
    if (id === activeResumeIdRef.current) return;
    if (!resumesRef.current.some((r) => r.id === id)) return;
    activeResumeIdRef.current = id;
    setActiveResumeId(id);
    setStoredActiveId(id);
  }, []);

  const createResume = useCallback(
    (title?: string, yaml?: string): ResumeRecord => {
      const fresh = createResumeRecord(
        title?.trim() || "New Resume",
        yaml ?? STARTER_TEMPLATE_YAML,
      );
      commit([...resumesRef.current, fresh], fresh.id);
      return fresh;
    },
    [commit],
  );

  const updateResumeById = useCallback(
    (id: string, patch: { title?: string; yaml?: string }): ResumeRecord | null => {
      const existing = resumesRef.current.find((r) => r.id === id);
      if (!existing) return null;
      const updatedRecord: ResumeRecord = {
        ...existing,
        title: patch.title !== undefined ? patch.title.trim() || "Untitled Resume" : existing.title,
        yaml: patch.yaml !== undefined ? patch.yaml : existing.yaml,
        updatedAt: new Date().toISOString(),
      };
      const next = resumesRef.current.map((r) => (r.id === id ? updatedRecord : r));
      commit(next);
      return updatedRecord;
    },
    [commit],
  );

  const applySyncedResumes = useCallback(
    (nextResumes: ResumeRecord[]) => {
      if (nextResumes.length === 0) return;
      const currentActiveId = activeResumeIdRef.current;
      const nextActiveId = nextResumes.some((r) => r.id === currentActiveId)
        ? currentActiveId
        : nextResumes[0].id;
      commit(nextResumes, nextActiveId);
    },
    [commit],
  );

  const importResume = useCallback(
    (title: string, yaml: string) => {
      const fresh = createResumeRecord(title.trim() || "Imported Resume", yaml);
      commit([...resumesRef.current, fresh], fresh.id);
    },
    [commit],
  );

  const importResumes = useCallback(
    (items: Array<{ title: string; yaml: string }>): string[] => {
      if (items.length === 0) return [];
      const created = items.map((item) =>
        createResumeRecord(item.title.trim() || "Imported Resume", item.yaml),
      );
      commit([...resumesRef.current, ...created], created[created.length - 1].id);
      return created.map((r) => r.id);
    },
    [commit],
  );

  const duplicateResume = useCallback(
    (id: string): string => {
      const { updated, newId } = duplicateResumeRecord(
        resumesRef.current,
        id,
        STARTER_TEMPLATE_YAML,
      );
      commit(updated, newId);
      return newId;
    },
    [commit],
  );

  const renameResume = useCallback(
    (id: string, newTitle: string) => {
      commit(renameResumeRecord(resumesRef.current, id, newTitle));
    },
    [commit],
  );

  const deleteResume = useCallback(
    (id: string) => {
      const { updated, nextActiveId } = deleteResumeRecord(
        resumesRef.current,
        id,
        STARTER_TEMPLATE_YAML,
      );
      commit(updated, id === activeResumeIdRef.current ? nextActiveId : undefined);
    },
    [commit],
  );

  const updateActiveYaml = useCallback(
    (yaml: string) => {
      const currentActiveId = activeResumeIdRef.current;
      const next = resumesRef.current.map((r) =>
        r.id === currentActiveId ? { ...r, yaml, updatedAt: new Date().toISOString() } : r,
      );
      resumesRef.current = next;
      setResumes(next);
      scheduleSave(next);
    },
    [scheduleSave],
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
    updateResumeById,
    applySyncedResumes,
  };
}
