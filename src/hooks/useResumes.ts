import { useState, useCallback, useEffect, useMemo } from "react";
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
} from "../utils/cvStorage";
import { getInitialCvYaml } from "../services/cvRenderer";
import { STARTER_TEMPLATE_YAML } from "../config/options";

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

export function useResumes() {
  const [initial] = useState(initResumesState);
  const [resumes, setResumes] = useState<ResumeRecord[]>(initial.resumes);
  const [activeResumeId, setActiveResumeId] = useState<string>(initial.activeId);

  useEffect(() => {
    if (initial.isFresh) {
      saveStoredResumes(initial.resumes);
      setStoredActiveId(initial.activeId);
    }
  }, [initial]);

  const commit = useCallback((nextResumes: ResumeRecord[], nextActiveId?: string) => {
    setResumes(nextResumes);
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

  const duplicateResume = useCallback(
    (id: string) => {
      const { updated, newId } = duplicateResumeRecord(resumes, id);
      commit(updated, newId);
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
      const { updated, nextActiveId } = deleteResumeRecord(resumes, id);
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
        saveStoredResumes(next);
        return next;
      });
    },
    [activeResumeId],
  );

  return {
    resumes,
    activeResumeId,
    activeResume,
    selectResume,
    createResume,
    importResume,
    duplicateResume,
    renameResume,
    deleteResume,
    updateActiveYaml,
  };
}
