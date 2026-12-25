import { describe, expect, it } from "vite-plus/test";
import {
  createDefaultAccordionState,
  DEFAULT_CV_TOP_OPEN,
  DEFAULT_DESIGN_OPEN,
  DEFAULT_LOCALE_OPEN,
  DEFAULT_SETTINGS_OPEN,
  resolveAccordionUpdate,
} from "./useEditorPanelState";

describe("useEditorPanelState defaults", () => {
  it("opens only the primary group for each editor tab", () => {
    expect(DEFAULT_CV_TOP_OPEN).toEqual(["personal"]);
    expect(DEFAULT_DESIGN_OPEN).toEqual(["page"]);
    expect(DEFAULT_LOCALE_OPEN).toEqual(["language"]);
    expect(DEFAULT_SETTINGS_OPEN).toEqual(["general"]);
  });

  it("keeps CV section/entry open state lazy until first interaction", () => {
    const state = createDefaultAccordionState();
    expect(state.cvSectionsOpen).toBeNull();
    expect(state.cvEntriesOpen).toEqual({});
  });

  it("applies partial and functional accordion updates", () => {
    const state = createDefaultAccordionState();
    expect(resolveAccordionUpdate(state, { designOpen: ["page", "colors"] }).designOpen).toEqual([
      "page",
      "colors",
    ]);
    expect(
      resolveAccordionUpdate(state, (prev) => ({
        ...prev,
        cvTopOpen: [...prev.cvTopOpen, "social"],
      })).cvTopOpen,
    ).toEqual(["personal", "social"]);
  });
});
