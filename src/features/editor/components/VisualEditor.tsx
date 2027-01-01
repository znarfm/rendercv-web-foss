import React, { useEffect, useLayoutEffect, useRef, useState, Suspense, lazy } from "react";
import { ChevronsDownUp, ChevronsUpDown, Globe, Palette, Settings, User } from "lucide-react";

import type {
  RenderCVFormModel,
  RenderCVSocial,
  EditorTab,
} from "@/features/editor/utils/yamlAdapter";
import {
  getTabYaml,
  modelToYaml,
  updateModelFromTabYaml,
  yamlToModel,
} from "@/features/editor/utils/yamlAdapter";
import type { StoredPhoto } from "@/features/resumes/storage/photoStorage";
import type { EditorPanelStateController } from "@/features/editor/hooks/useEditorPanelState";
import {
  CV_TOP_ACCORDION_KEYS,
  DESIGN_ACCORDION_KEYS,
  LOCALE_ACCORDION_KEYS,
  SETTINGS_ACCORDION_KEYS,
} from "@/features/editor/hooks/useEditorPanelState";
import { SectionEditor } from "@/features/editor/components/section/SectionEditor";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { CustomConnectionsSection, type CustomConnection } from "./CustomConnectionsSection";
import { PersonalInfoSection } from "./PersonalInfoSection";
import { SocialNetworksSection } from "./SocialNetworksSection";

const DesignEditor = lazy(() =>
  import("@/features/design/components/DesignEditor").then((m) => ({ default: m.DesignEditor })),
);
const LocaleTab = lazy(() => import("./LocaleTab").then((m) => ({ default: m.LocaleTab })));
const SettingsTab = lazy(() => import("./SettingsTab").then((m) => ({ default: m.SettingsTab })));
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const YamlEditor = lazy(() => import("./YamlEditor"));

const EDITOR_TAB_ICONS: Record<EditorTab, React.ReactNode> = {
  CV: <User className="size-3.5" />,
  Design: <Palette className="size-3.5" />,
  Locale: <Globe className="size-3.5" />,
  Settings: <Settings className="size-3.5" />,
};

const EDITOR_TAB_STYLES: Record<EditorTab, { trigger: string; indicator: string; dot: string }> = {
  CV: {
    trigger: "hover:[&_svg]:text-tab-cv data-active:text-tab-cv dark:data-active:text-tab-cv",
    indicator:
      "border-tab-cv-border bg-tab-cv-subtle shadow-none dark:border-tab-cv-border dark:bg-tab-cv-subtle",
    dot: "bg-tab-cv",
  },
  Design: {
    trigger:
      "hover:[&_svg]:text-tab-design data-active:text-tab-design dark:data-active:text-tab-design",
    indicator:
      "border-tab-design-border bg-tab-design-subtle shadow-none dark:border-tab-design-border dark:bg-tab-design-subtle",
    dot: "bg-tab-design",
  },
  Locale: {
    trigger:
      "hover:[&_svg]:text-tab-locale data-active:text-tab-locale dark:data-active:text-tab-locale",
    indicator:
      "border-tab-locale-border bg-tab-locale-subtle shadow-none dark:border-tab-locale-border dark:bg-tab-locale-subtle",
    dot: "bg-tab-locale",
  },
  Settings: {
    trigger:
      "hover:[&_svg]:text-tab-settings data-active:text-tab-settings dark:data-active:text-tab-settings",
    indicator:
      "border-tab-settings-border bg-tab-settings-subtle shadow-none dark:border-tab-settings-border dark:bg-tab-settings-subtle",
    dot: "bg-tab-settings",
  },
};

const EDITOR_TABS: readonly EditorTab[] = ["CV", "Design", "Locale", "Settings"];

interface VisualEditorProps {
  model: RenderCVFormModel;
  activeTab: EditorTab;
  onTabChange: (tab: EditorTab) => void;
  viewMode: "form" | "yaml";
  effectiveTheme: "light" | "dark";
  photo?: StoredPhoto | null;
  photoPreviewUrl?: string | null;
  onUploadPhoto?: (file: File) => void;
  onRemovePhoto?: () => void;
  onChange: (updated: RenderCVFormModel) => void;
  onTabYamlError?: (err: string | null) => void;
  panelState?: EditorPanelStateController;
}

export const VisualEditor: React.FC<VisualEditorProps> = ({
  model,
  activeTab,
  onTabChange,
  viewMode,
  effectiveTheme,
  photo,
  photoPreviewUrl,
  onUploadPhoto,
  onRemovePhoto,
  onChange,
  onTabYamlError,
  panelState,
}) => {
  const scrollViewportRef = useRef<HTMLDivElement | null>(null);
  const accordionState = panelState?.accordionState;
  const updateAccordionState = panelState?.updateAccordionState;
  const getScrollTop = panelState?.getScrollTop;
  const setScrollTop = panelState?.setScrollTop;

  useLayoutEffect(() => {
    if (viewMode !== "form" || !getScrollTop) return;
    const el = scrollViewportRef.current;
    if (!el) return;
    const target = getScrollTop(activeTab);
    el.scrollTop = target;
    const frame = window.requestAnimationFrame(() => {
      if (scrollViewportRef.current) {
        scrollViewportRef.current.scrollTop = target;
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeTab, viewMode, getScrollTop]);

  const handleViewportScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (viewMode !== "form" || !setScrollTop) return;
    setScrollTop(activeTab, e.currentTarget.scrollTop);
  };
  const [yamlDraft, setYamlDraft] = useState<{
    key: string;
    value: string;
    baseSerialized: string;
  } | null>(null);
  const [yamlScope, setYamlScope] = useState<"section" | "full">("section");
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: "social"; index: number; label: string }
    | { kind: "connection"; index: number; label: string }
    | null
  >(null);

  const confirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === "social") {
      handleRemoveSocial(pendingDelete.index);
    } else {
      handleRemoveConnection(pendingDelete.index);
    }
    setPendingDelete(null);
  };

  const draftKey = yamlScope === "full" ? `full:${viewMode}` : `${activeTab}:${viewMode}`;
  const serializedModelYaml =
    viewMode === "yaml"
      ? yamlScope === "full"
        ? modelToYaml(model)
        : getTabYaml(model, activeTab)
      : "";

  const isDraftStale =
    yamlDraft !== null &&
    (yamlDraft.key !== draftKey || yamlDraft.baseSerialized !== serializedModelYaml);
  const activeDraft = yamlDraft !== null && !isDraftStale ? yamlDraft : null;
  const editorYaml = activeDraft !== null ? activeDraft.value : serializedModelYaml;
  const reportedErrorRef = useRef(false);

  useEffect(() => {
    if (isDraftStale && reportedErrorRef.current) {
      const discardedInvalid = Boolean(yamlDraft && yamlDraft.value.trim().length > 0);
      reportedErrorRef.current = false;
      onTabYamlError?.(null);
      if (discardedInvalid) {
        toast.warning("Unsaved invalid YAML draft was discarded.");
      }
    }
  }, [isDraftStale, onTabYamlError, yamlDraft]);

  const handleYamlScopeChange = (nextScope: "section" | "full") => {
    if (nextScope === yamlScope) return;
    if (reportedErrorRef.current && yamlDraft && yamlDraft.value.trim().length > 0) {
      toast.warning("Unsaved invalid YAML draft was discarded.");
    }
    setYamlScope(nextScope);
    setYamlDraft(null);
    reportedErrorRef.current = false;
    onTabYamlError?.(null);
  };

  const handleTabYamlChange = (value?: string) => {
    const val = value ?? "";
    const { model: nextModel, error } =
      yamlScope === "full" ? yamlToModel(val) : updateModelFromTabYaml(model, activeTab, val);
    if (error) {
      reportedErrorRef.current = true;
      setYamlDraft({
        key: draftKey,
        value: val,
        baseSerialized: serializedModelYaml,
      });
      onTabYamlError?.(error);
    } else if (nextModel) {
      reportedErrorRef.current = false;
      const nextSerialized =
        yamlScope === "full" ? modelToYaml(nextModel) : getTabYaml(nextModel, activeTab);
      setYamlDraft({
        key: draftKey,
        value: val,
        baseSerialized: nextSerialized,
      });
      onTabYamlError?.(null);
      onChange(nextModel);
    }
  };

  const updateLocale = (fields: Record<string, unknown>) => {
    onChange({
      ...model,
      locale: {
        ...model.locale,
        ...fields,
      },
    });
  };

  const updateSettings = (fields: Record<string, unknown>) => {
    onChange({
      ...model,
      settings: {
        ...model.settings,
        ...fields,
      },
    });
  };

  const updateCv = (fields: Partial<RenderCVFormModel["cv"]>) => {
    onChange({
      ...model,
      cv: {
        ...model.cv,
        ...fields,
      },
    });
  };

  const localeRecord = (model.locale ?? {}) as Record<string, unknown>;
  const settingsRecord = (model.settings ?? {}) as Record<string, unknown>;
  const socialNetworks = Array.isArray(model.cv.social_networks)
    ? model.cv.social_networks.filter(
        (item): item is RenderCVSocial =>
          item !== null && typeof item === "object" && !Array.isArray(item),
      )
    : [];

  const handleAddSocial = () => {
    const list = [...socialNetworks, { network: "GitHub", username: "" }];
    updateCv({ social_networks: list });
  };

  const handleUpdateSocial = (index: number, updated: Partial<RenderCVSocial>) => {
    const list = [...socialNetworks];
    list[index] = { ...list[index], ...updated };
    updateCv({ social_networks: list });
  };

  const handleRemoveSocial = (index: number) => {
    updateCv({ social_networks: socialNetworks.filter((_, i) => i !== index) });
  };

  const rawCustomConnections = (model.cv as Record<string, unknown>).custom_connections;
  const customConnections = Array.isArray(rawCustomConnections)
    ? rawCustomConnections.filter(
        (item): item is CustomConnection =>
          item !== null && typeof item === "object" && !Array.isArray(item),
      )
    : [];

  const handleAddConnection = () => {
    updateCv({
      custom_connections: [
        ...customConnections,
        { placeholder: "Link", url: "https://", fontawesome_icon: "link" },
      ],
    });
  };

  const handleUpdateConnection = (index: number, patch: Partial<CustomConnection>) => {
    const next = [...customConnections];
    next[index] = { ...next[index], ...patch };
    updateCv({ custom_connections: next });
  };

  const handleRemoveConnection = (index: number) => {
    updateCv({ custom_connections: customConnections.filter((_, i) => i !== index) });
  };

  const sectionKeys = Object.keys(model.cv.sections || {});
  const defaultOpenSection = sectionKeys.length > 0 ? [sectionKeys[0]] : [];
  const activeOpenSections =
    activeTab === "CV"
      ? (accordionState?.cvSectionsOpen ?? defaultOpenSection)
      : activeTab === "Design"
        ? (accordionState?.designOpen ?? [])
        : activeTab === "Locale"
          ? (accordionState?.localeOpen ?? [])
          : (accordionState?.settingsOpen ?? []);
  const allAccordionsOpen =
    activeTab === "CV"
      ? CV_TOP_ACCORDION_KEYS.every((key) => accordionState?.cvTopOpen.includes(key)) &&
        sectionKeys.every((key) => activeOpenSections.includes(key))
      : activeTab === "Design"
        ? DESIGN_ACCORDION_KEYS.every((key) => activeOpenSections.includes(key))
        : activeTab === "Locale"
          ? LOCALE_ACCORDION_KEYS.every((key) => activeOpenSections.includes(key))
          : SETTINGS_ACCORDION_KEYS.every((key) => activeOpenSections.includes(key));

  const handleToggleAllAccordions = () => {
    if (!updateAccordionState || !accordionState) return;
    if (activeTab === "CV") {
      if (allAccordionsOpen) {
        updateAccordionState({ cvTopOpen: [], cvSectionsOpen: [], cvEntriesOpen: {} });
      } else {
        const allEntries: Record<string, string[]> = {};
        for (const key of sectionKeys) {
          const items = Array.isArray(model.cv.sections?.[key])
            ? (model.cv.sections[key] as unknown[])
            : [];
          allEntries[key] = items.map((_, idx) => String(idx));
        }
        updateAccordionState({
          cvTopOpen: [...CV_TOP_ACCORDION_KEYS],
          cvSectionsOpen: [...sectionKeys],
          cvEntriesOpen: { ...accordionState.cvEntriesOpen, ...allEntries },
        });
      }
      return;
    }

    if (activeTab === "Design") {
      updateAccordionState({
        designOpen: allAccordionsOpen ? [] : [...DESIGN_ACCORDION_KEYS],
      });
    } else if (activeTab === "Locale") {
      updateAccordionState({
        localeOpen: allAccordionsOpen ? [] : [...LOCALE_ACCORDION_KEYS],
      });
    } else {
      updateAccordionState({
        settingsOpen: allAccordionsOpen ? [] : [...SETTINGS_ACCORDION_KEYS],
      });
    }
  };

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => onTabChange(value as EditorTab)}
      data-tab-accent={activeTab}
      className="@container flex h-full min-h-0 min-w-0 flex-col gap-0 bg-card"
    >
      <h2 className="sr-only">Resume editor</h2>
      {/* Sub Tabs Navigation (CV | Design | Locale | Settings) */}
      <div className="flex min-w-0 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-3 py-2 @md:px-6 @md:py-2.5">
        <TabsList
          className="h-11! w-full max-w-full min-w-0 border border-border/60 bg-muted/60 pointer-coarse:h-11! lg:h-9!"
          indicatorClassName={EDITOR_TAB_STYLES[activeTab].indicator}
        >
          {EDITOR_TABS.map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className={cn(
                "min-w-0 gap-1 px-1.5 text-xs text-muted-foreground transition-colors @sm:gap-1.5 @sm:px-2.5 @sm:text-sm @lg:px-3.5 [&_svg]:transition-colors",
                EDITOR_TAB_STYLES[tab].trigger,
              )}
            >
              {EDITOR_TAB_ICONS[tab]}
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      {viewMode === "yaml" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-1.5 @md:px-6">
            <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
              <span
                aria-hidden="true"
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  yamlScope === "full"
                    ? "bg-muted-foreground/50"
                    : EDITOR_TAB_STYLES[activeTab].dot,
                )}
              />
              <span className="truncate">
                {yamlScope === "full" ? "Full document YAML" : `${activeTab} section YAML`}
              </span>
            </span>
            <ToggleGroup
              variant="outline"
              size="sm"
              spacing={0}
              aria-label="YAML editing scope"
              value={[yamlScope]}
              onValueChange={(next) => {
                const selected = next[0];
                if (selected === "section" || selected === "full") {
                  handleYamlScopeChange(selected);
                }
              }}
              className="shrink-0"
            >
              <ToggleGroupItem value="section" className="px-3 text-xs lg:h-6! lg:px-2.5">
                Section
              </ToggleGroupItem>
              <ToggleGroupItem value="full" className="px-3 text-xs lg:h-6! lg:px-2.5">
                Full
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          <div className="relative min-h-0 flex-1">
            <ErrorBoundary compact key={activeTab} fallbackTitle="Failed to load YAML editor">
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center gap-2 p-5 text-sm text-muted-foreground">
                    <Spinner />
                    <span>Loading YAML editor...</span>
                  </div>
                }
              >
                <YamlEditor
                  path={
                    yamlScope === "full"
                      ? "rendercv-full.yaml"
                      : `rendercv-${activeTab.toLowerCase()}.yaml`
                  }
                  theme={effectiveTheme === "dark" ? "vs-dark" : "light"}
                  value={editorYaml}
                  onChange={handleTabYamlChange}
                />
              </Suspense>
            </ErrorBoundary>
          </div>
        </div>
      ) : (
        <ScrollArea
          className="min-h-0 flex-1"
          viewportRef={scrollViewportRef}
          onViewportScroll={handleViewportScroll}
        >
          <div className="@container mx-auto w-full max-w-2xl px-3 py-4 @md:px-6 @md:py-6">
            {accordionState && updateAccordionState && (
              <div className="-mt-1 mb-3 flex justify-end @md:-mt-2 @md:mb-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleToggleAllAccordions}
                  className="gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
                  aria-label={
                    allAccordionsOpen
                      ? `Collapse all ${activeTab} sections`
                      : `Expand all ${activeTab} sections`
                  }
                >
                  {allAccordionsOpen ? (
                    <ChevronsDownUp className="size-3.5" />
                  ) : (
                    <ChevronsUpDown className="size-3.5" />
                  )}
                  {allAccordionsOpen ? "Collapse all" : "Expand all"}
                </Button>
              </div>
            )}
            <TabsContent value="CV" className="flex flex-col gap-4">
              <Accordion
                multiple
                {...(accordionState && updateAccordionState
                  ? {
                      value: accordionState.cvTopOpen,
                      onValueChange: (next) => updateAccordionState({ cvTopOpen: next }),
                    }
                  : { defaultValue: ["personal"] })}
                className="gap-3"
              >
                <PersonalInfoSection
                  cv={model.cv}
                  photo={photo}
                  photoPreviewUrl={photoPreviewUrl}
                  onUploadPhoto={onUploadPhoto}
                  onRemovePhoto={onRemovePhoto}
                  onUpdateCv={updateCv}
                />

                <SocialNetworksSection
                  socialNetworks={socialNetworks}
                  onAdd={handleAddSocial}
                  onUpdate={handleUpdateSocial}
                  onRequestDelete={(index, label) =>
                    setPendingDelete({ kind: "social", index, label })
                  }
                />

                <CustomConnectionsSection
                  connections={customConnections}
                  onAdd={handleAddConnection}
                  onUpdate={handleUpdateConnection}
                  onRequestDelete={(index, label) =>
                    setPendingDelete({ kind: "connection", index, label })
                  }
                />
              </Accordion>

              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span className="shrink-0 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    Sections
                  </span>
                  <Separator className="flex-1" />
                </div>
                <SectionEditor
                  sections={model.cv.sections || {}}
                  onChange={(nextSections) => updateCv({ sections: nextSections })}
                  {...(accordionState && updateAccordionState
                    ? {
                        openSections: accordionState.cvSectionsOpen ?? defaultOpenSection,
                        onOpenSectionsChange: (updater) =>
                          updateAccordionState((prev) => ({
                            ...prev,
                            cvSectionsOpen: updater(prev.cvSectionsOpen ?? defaultOpenSection),
                          })),
                        openEntries: accordionState.cvEntriesOpen,
                        onOpenEntriesChange: (updater) =>
                          updateAccordionState((prev) => ({
                            ...prev,
                            cvEntriesOpen: updater(prev.cvEntriesOpen),
                          })),
                      }
                    : {})}
                />
              </div>
            </TabsContent>

            <TabsContent value="Design">
              <ErrorBoundary compact key={activeTab} fallbackTitle="Failed to load design editor">
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                      <Spinner />
                      <span>Loading design editor...</span>
                    </div>
                  }
                >
                  <DesignEditor
                    model={model}
                    onChange={onChange}
                    openSections={accordionState?.designOpen}
                    onOpenSectionsChange={
                      updateAccordionState
                        ? (next) => updateAccordionState({ designOpen: next })
                        : undefined
                    }
                    hasPhoto={Boolean(photo || (model.cv as Record<string, unknown>).photo)}
                  />
                </Suspense>
              </ErrorBoundary>
            </TabsContent>

            <TabsContent value="Locale" className="flex flex-col gap-4">
              <ErrorBoundary compact key={activeTab} fallbackTitle="Failed to load locale settings">
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                      <Spinner />
                      <span>Loading locale settings...</span>
                    </div>
                  }
                >
                  <LocaleTab
                    locale={localeRecord}
                    onUpdate={updateLocale}
                    openSections={accordionState?.localeOpen}
                    onOpenSectionsChange={
                      updateAccordionState
                        ? (next) => updateAccordionState({ localeOpen: next })
                        : undefined
                    }
                  />
                </Suspense>
              </ErrorBoundary>
            </TabsContent>

            <TabsContent value="Settings" className="flex flex-col gap-4">
              <ErrorBoundary compact key={activeTab} fallbackTitle="Failed to load settings">
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                      <Spinner />
                      <span>Loading settings...</span>
                    </div>
                  }
                >
                  <SettingsTab
                    settings={settingsRecord}
                    onUpdate={updateSettings}
                    openSections={accordionState?.settingsOpen}
                    onOpenSectionsChange={
                      updateAccordionState
                        ? (next) => updateAccordionState({ settingsOpen: next })
                        : undefined
                    }
                  />
                </Suspense>
              </ErrorBoundary>
            </TabsContent>
          </div>
        </ScrollArea>
      )}

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingDelete?.kind === "social"
                ? "Remove social network?"
                : "Remove custom connection?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{pendingDelete?.label}&rdquo; will be removed from this resume.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Tabs>
  );
};
