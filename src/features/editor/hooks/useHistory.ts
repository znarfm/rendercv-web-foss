import { useCallback, useState } from "react";
import type { RenderCVFormModel } from "@/features/editor/utils/yamlAdapter";

const MAX_HISTORY_ENTRIES = 50;

interface HistoryState {
  resumeId: string;
  past: RenderCVFormModel[];
  future: RenderCVFormModel[];
}

export function useHistory(activeResumeId: string) {
  const [history, setHistory] = useState<HistoryState>({
    resumeId: activeResumeId,
    past: [],
    future: [],
  });

  const isActive = history.resumeId === activeResumeId;
  const past = isActive ? history.past : [];
  const future = isActive ? history.future : [];

  const pushHistory = useCallback(
    (snapshot: RenderCVFormModel) => {
      setHistory((prev) => {
        const prevPast = prev.resumeId === activeResumeId ? prev.past : [];
        return {
          resumeId: activeResumeId,
          past: [...prevPast.slice(-(MAX_HISTORY_ENTRIES - 1)), snapshot],
          future: [],
        };
      });
    },
    [activeResumeId],
  );

  const undo = useCallback(
    (current: RenderCVFormModel | null): RenderCVFormModel | null => {
      if (!current || history.resumeId !== activeResumeId || history.past.length === 0) {
        return null;
      }
      const previous = history.past[history.past.length - 1];
      setHistory({
        resumeId: activeResumeId,
        past: history.past.slice(0, -1),
        future: [current, ...history.future.slice(0, MAX_HISTORY_ENTRIES - 1)],
      });
      return previous;
    },
    [activeResumeId, history],
  );

  const redo = useCallback(
    (current: RenderCVFormModel | null): RenderCVFormModel | null => {
      if (!current || history.resumeId !== activeResumeId || history.future.length === 0) {
        return null;
      }
      const next = history.future[0];
      setHistory({
        resumeId: activeResumeId,
        past: [...history.past.slice(-(MAX_HISTORY_ENTRIES - 1)), current],
        future: history.future.slice(1),
      });
      return next;
    },
    [activeResumeId, history],
  );

  return {
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    pushHistory,
    undo,
    redo,
  };
}
