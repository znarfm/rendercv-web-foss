import { useCallback, useRef, useState } from "react";
import type { EditorTab } from "@/features/editor/utils/yamlAdapter";

export const DEFAULT_CV_TOP_OPEN: string[] = ["personal"];
export const DEFAULT_DESIGN_OPEN: string[] = ["page"];
export const DEFAULT_LOCALE_OPEN: string[] = ["language"];
export const DEFAULT_SETTINGS_OPEN: string[] = ["general"];
export const CV_TOP_ACCORDION_KEYS = ["personal", "social", "connections"] as const;
export const DESIGN_ACCORDION_KEYS = [
  "page",
  "colors",
  "typography",
  "fonts",
  "header",
  "advanced",
] as const;
export const LOCALE_ACCORDION_KEYS = ["language", "terms", "phrases", "months"] as const;
export const SETTINGS_ACCORDION_KEYS = ["general", "keywords"] as const;

export interface EditorAccordionState {
  cvTopOpen: string[];
  /** `null` until initialized or edited, so callers default to all current section keys. */
  cvSectionsOpen: string[] | null;
  cvEntriesOpen: Record<string, string[]>;
  designOpen: string[];
  localeOpen: string[];
  settingsOpen: string[];
}

export type EditorAccordionUpdater =
  | Partial<EditorAccordionState>
  | ((prev: EditorAccordionState) => EditorAccordionState);

export function createDefaultAccordionState(): EditorAccordionState {
  return {
    cvTopOpen: DEFAULT_CV_TOP_OPEN,
    cvSectionsOpen: null,
    cvEntriesOpen: {},
    designOpen: DEFAULT_DESIGN_OPEN,
    localeOpen: DEFAULT_LOCALE_OPEN,
    settingsOpen: DEFAULT_SETTINGS_OPEN,
  };
}

export function resolveAccordionUpdate(
  prev: EditorAccordionState,
  update: EditorAccordionUpdater,
): EditorAccordionState {
  return typeof update === "function" ? update(prev) : { ...prev, ...update };
}

export interface EditorPanelStateController {
  accordionState: EditorAccordionState;
  updateAccordionState: (update: EditorAccordionUpdater) => void;
  getScrollTop: (tab: EditorTab) => number;
  setScrollTop: (tab: EditorTab, scrollTop: number) => void;
  deleteResumePanelState: (resumeId: string) => void;
}

export function useEditorPanelState(activeResumeId: string): EditorPanelStateController {
  const [accordionByResume, setAccordionByResume] = useState<Record<string, EditorAccordionState>>(
    {},
  );
  const scrollByResumeRef = useRef<Record<string, Partial<Record<EditorTab, number>>>>({});

  const accordionState = accordionByResume[activeResumeId] ?? createDefaultAccordionState();

  const updateAccordionState = useCallback(
    (update: EditorAccordionUpdater) => {
      setAccordionByResume((prev) => {
        const current = prev[activeResumeId] ?? createDefaultAccordionState();
        const next = resolveAccordionUpdate(current, update);
        if (next === current) return prev;
        return { ...prev, [activeResumeId]: next };
      });
    },
    [activeResumeId],
  );

  const getScrollTop = useCallback(
    (tab: EditorTab): number => scrollByResumeRef.current[activeResumeId]?.[tab] ?? 0,
    [activeResumeId],
  );

  const setScrollTop = useCallback(
    (tab: EditorTab, scrollTop: number) => {
      const existing = scrollByResumeRef.current[activeResumeId];
      if (existing) {
        existing[tab] = scrollTop;
      } else {
        scrollByResumeRef.current[activeResumeId] = { [tab]: scrollTop };
      }
    },
    [activeResumeId],
  );

  const deleteResumePanelState = useCallback((resumeId: string) => {
    delete scrollByResumeRef.current[resumeId];
    setAccordionByResume((prev) => {
      if (!(resumeId in prev)) return prev;
      const next = { ...prev };
      delete next[resumeId];
      return next;
    });
  }, []);

  return {
    accordionState,
    updateAccordionState,
    getScrollTop,
    setScrollTop,
    deleteResumePanelState,
  };
}
