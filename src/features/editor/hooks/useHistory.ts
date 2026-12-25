import { useCallback, useRef, useState } from "react";
import type { RenderCVFormModel } from "@/features/editor/utils/yamlAdapter";

const MAX_HISTORY_ENTRIES = 50;
export const HISTORY_COALESCE_WINDOW_MS = 600;

export interface HistoryState {
  resumeId: string;
  past: RenderCVFormModel[];
  future: RenderCVFormModel[];
}

export function applyPushHistory(
  prev: HistoryState,
  activeResumeId: string,
  snapshot: RenderCVFormModel,
  shouldCoalesce: boolean,
): HistoryState {
  if (prev.resumeId !== activeResumeId) {
    return {
      resumeId: activeResumeId,
      past: [snapshot],
      future: [],
    };
  }
  if (shouldCoalesce && prev.past.length > 0) {
    return prev.future.length === 0 ? prev : { ...prev, future: [] };
  }
  return {
    resumeId: activeResumeId,
    past: [...prev.past.slice(-(MAX_HISTORY_ENTRIES - 1)), snapshot],
    future: [],
  };
}

export function useHistory(activeResumeId: string) {
  const [history, setHistory] = useState<HistoryState>({
    resumeId: activeResumeId,
    past: [],
    future: [],
  });
  const lastPushAtRef = useRef<{ resumeId: string; timestamp: number } | null>(null);

  const isActive = history.resumeId === activeResumeId;
  const past = isActive ? history.past : [];
  const future = isActive ? history.future : [];

  const pushHistory = useCallback(
    (snapshot: RenderCVFormModel) => {
      const now = Date.now();
      const last = lastPushAtRef.current;
      const shouldCoalesce =
        last !== null &&
        last.resumeId === activeResumeId &&
        now - last.timestamp < HISTORY_COALESCE_WINDOW_MS;

      lastPushAtRef.current = { resumeId: activeResumeId, timestamp: now };

      setHistory((prev) => applyPushHistory(prev, activeResumeId, snapshot, shouldCoalesce));
    },
    [activeResumeId],
  );

  const undo = useCallback(
    (current: RenderCVFormModel | null): RenderCVFormModel | null => {
      lastPushAtRef.current = null;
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
      lastPushAtRef.current = null;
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
