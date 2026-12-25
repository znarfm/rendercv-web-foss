import React, { useRef, useState, Suspense, lazy } from "react";
import {
  Globe,
  ImagePlus,
  Link2,
  Palette,
  Plus,
  Settings,
  Share2,
  Trash2,
  User,
} from "lucide-react";

import type { RenderCVFormModel, RenderCVSocial, EditorTab } from "../utils/yamlAdapter";
import { getTabYaml, modelToYaml, updateModelFromTabYaml, yamlToModel } from "../utils/yamlAdapter";
import { SOCIAL_PLATFORM_OPTIONS } from "../config/options";
import { ACCEPTED_PHOTO_TYPES, type StoredPhoto } from "../utils/photoStorage";
import { SectionEditor } from "./SectionEditor";
import { MultiValueField, TextField, str } from "./editor/ContactFields";
import { LocaleTab } from "./editor/LocaleTab";
import { SettingsTab } from "./editor/SettingsTab";

const DesignEditor = lazy(() =>
  import("./design/DesignEditor").then((m) => ({ default: m.DesignEditor })),
);
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Card } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const YamlEditor = lazy(() => import("./YamlEditor"));

const EDITOR_TAB_ICONS: Record<EditorTab, React.ReactNode> = {
  CV: <User className="size-3.5" />,
  Design: <Palette className="size-3.5" />,
  Locale: <Globe className="size-3.5" />,
  Settings: <Settings className="size-3.5" />,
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
}) => {
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [yamlDraft, setYamlDraft] = useState<{ key: string; value: string } | null>(null);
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
  const editorYaml =
    yamlDraft?.key === draftKey
      ? yamlDraft.value
      : yamlScope === "full"
        ? modelToYaml(model)
        : getTabYaml(model, activeTab);

  const handleYamlScopeChange = (nextScope: "section" | "full") => {
    if (nextScope === yamlScope) return;
    setYamlScope(nextScope);
    setYamlDraft(null);
    onTabYamlError?.(null);
  };

  const handleTabYamlChange = (value?: string) => {
    const val = value ?? "";
    setYamlDraft({ key: draftKey, value: val });
    const { model: nextModel, error } =
      yamlScope === "full" ? yamlToModel(val) : updateModelFromTabYaml(model, activeTab, val);
    if (error) {
      onTabYamlError?.(error);
    } else if (nextModel) {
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
  const socialNetworks = model.cv.social_networks || [];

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

  const customConnections =
    ((model.cv as Record<string, unknown>).custom_connections as Array<{
      placeholder: string;
      url?: string;
      fontawesome_icon: string;
    }>) || [];

  const handleAddConnection = () => {
    updateCv({
      custom_connections: [
        ...customConnections,
        { placeholder: "Link", url: "https://", fontawesome_icon: "link" },
      ],
    });
  };

  const handleUpdateConnection = (
    index: number,
    patch: Partial<{ placeholder: string; url: string; fontawesome_icon: string }>,
  ) => {
    const next = [...customConnections];
    next[index] = { ...next[index], ...patch };
    updateCv({ custom_connections: next });
  };

  const handleRemoveConnection = (index: number) => {
    updateCv({ custom_connections: customConnections.filter((_, i) => i !== index) });
  };

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => onTabChange(value as EditorTab)}
      className="flex h-full min-h-0 flex-col gap-0 bg-card"
    >
      {/* Sub Tabs Navigation (CV | Design | Locale | Settings) */}
      <div className="shrink-0 border-b border-border bg-background px-3 py-2 sm:px-6 sm:py-2.5">
        <TabsList className="h-9 w-full sm:w-fit">
          {EDITOR_TABS.map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className="min-h-8 gap-1.5 px-2 text-xs sm:px-4 sm:text-sm"
            >
              {EDITOR_TAB_ICONS[tab]}
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      {viewMode === "yaml" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-1.5 sm:px-6">
            <span className="truncate text-xs text-muted-foreground">
              {yamlScope === "full" ? "Full document YAML" : `${activeTab} section YAML`}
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
              <ToggleGroupItem value="section" className="h-6 px-2.5 text-xs">
                Section
              </ToggleGroupItem>
              <ToggleGroupItem value="full" className="h-6 px-2.5 text-xs">
                Full
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          <div className="relative min-h-0 flex-1">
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
          </div>
        </div>
      ) : (
        <ScrollArea className="min-h-0 flex-1">
          <div className="mx-auto w-full max-w-2xl px-3 py-4 sm:px-6 sm:py-6">
            <TabsContent value="CV" className="flex flex-col gap-4">
              <Accordion
                multiple
                defaultValue={["personal", "social", "connections"]}
                className="gap-3"
              >
                {/* Personal Information */}
                <Card size="sm" className="gap-0 py-0 ring-border">
                  <AccordionItem value="personal" className="not-last:border-b-0">
                    <AccordionTrigger className="px-4 py-3 text-sm font-semibold hover:no-underline">
                      <span className="flex items-center gap-2">
                        <User className="size-4 text-muted-foreground" />
                        Personal Information
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="px-4 pt-0 pb-4">
                      <Separator className="mb-4" />
                      <div className="flex flex-col gap-3">
                        <TextField
                          id="cv-name"
                          label="Name"
                          value={model.cv.name || ""}
                          onChange={(v) => updateCv({ name: v })}
                          placeholder="e.g. Meinard Francisco"
                        />
                        <TextField
                          id="cv-headline"
                          label="Headline"
                          value={model.cv.headline || ""}
                          onChange={(v) => updateCv({ headline: v })}
                          placeholder="e.g. Software Engineer"
                        />
                        <TextField
                          id="cv-location"
                          label="Location"
                          value={model.cv.location || ""}
                          onChange={(v) => updateCv({ location: v })}
                          placeholder="e.g. Antipolo, Philippines"
                        />
                        <MultiValueField
                          idPrefix="cv-email"
                          label="Email"
                          singularLabel="email"
                          type="email"
                          value={model.cv.email}
                          onChange={(v) => updateCv({ email: v })}
                          placeholder="email@example.com"
                        />
                        <MultiValueField
                          idPrefix="cv-phone"
                          label="Phone"
                          singularLabel="phone"
                          type="tel"
                          value={model.cv.phone}
                          onChange={(v) => updateCv({ phone: v })}
                          placeholder="+1 555 123 4567"
                        />
                        <MultiValueField
                          idPrefix="cv-website"
                          label="Website"
                          singularLabel="website"
                          type="url"
                          value={model.cv.website}
                          onChange={(v) => updateCv({ website: v })}
                          placeholder="https://..."
                        />
                        <Field>
                          <FieldLabel htmlFor="cv-photo">Photo</FieldLabel>
                          <input
                            ref={photoInputRef}
                            type="file"
                            accept={ACCEPTED_PHOTO_TYPES.join(",")}
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                onUploadPhoto?.(file);
                              }
                              e.target.value = "";
                            }}
                          />
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            {photoPreviewUrl && (
                              <img
                                src={photoPreviewUrl}
                                alt="CV portrait preview"
                                className="size-10 shrink-0 rounded-md border border-border object-cover"
                              />
                            )}
                            <ButtonGroup className="w-full">
                              <Input
                                id="cv-photo"
                                type="text"
                                className="h-9 flex-1"
                                value={str(model.cv.photo)}
                                onChange={(e) => updateCv({ photo: e.target.value || undefined })}
                                placeholder="Upload image or paste https://... URL"
                              />
                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <Button
                                      type="button"
                                      variant="outline"
                                      className="h-9 shrink-0 gap-1.5 px-3 text-xs"
                                      onClick={() => photoInputRef.current?.click()}
                                      aria-label="Upload photo"
                                    >
                                      <ImagePlus className="size-3.5" />
                                      Upload
                                    </Button>
                                  }
                                />
                                <TooltipContent>
                                  Upload PNG, JPEG, or WebP (max 5 MB)
                                </TooltipContent>
                              </Tooltip>
                              {(photo || model.cv.photo) && (
                                <Tooltip>
                                  <TooltipTrigger
                                    render={
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon-sm"
                                        className="size-9 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => {
                                          if (onRemovePhoto) {
                                            onRemovePhoto();
                                          } else {
                                            updateCv({ photo: undefined });
                                          }
                                        }}
                                        aria-label="Remove photo"
                                      >
                                        <Trash2 className="size-3.5" />
                                      </Button>
                                    }
                                  />
                                  <TooltipContent>Remove photo</TooltipContent>
                                </Tooltip>
                              )}
                            </ButtonGroup>
                          </div>
                          <FieldDescription className="text-xs">
                            {photo
                              ? `Stored locally in browser (${photo.filename}). Mounted into Typst WASM during render.`
                              : "Upload PNG/JPEG/WebP (max 5 MB) stored locally, or paste an HTTP(S) image URL."}
                          </FieldDescription>
                        </Field>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Card>

                {/* Social Networks */}
                <Card size="sm" className="gap-0 py-0 ring-border">
                  <AccordionItem value="social" className="not-last:border-b-0">
                    <div className="flex items-center gap-2 px-3 py-1.5 sm:px-4">
                      <AccordionTrigger className="min-w-0 flex-1 items-center gap-2 py-1.5 text-sm font-semibold hover:no-underline">
                        <Share2 className="size-4 shrink-0 text-muted-foreground" />
                        <span className="truncate">Social Networks</span>
                        <Badge variant="outline" className="text-[11px] font-normal tabular-nums">
                          {socialNetworks.length}
                        </Badge>
                      </AccordionTrigger>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 shrink-0 gap-1 px-2 text-xs text-primary hover:text-primary"
                        onClick={handleAddSocial}
                        aria-label="Add social network"
                      >
                        <Plus className="size-3.5" />
                        Add
                      </Button>
                    </div>
                    <AccordionContent className="px-4 pt-0 pb-4">
                      <Separator className="mb-3" />
                      {socialNetworks.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No social networks added.</p>
                      ) : (
                        <div className="flex flex-col gap-2.5">
                          {socialNetworks.map((sn, idx) => (
                            <div
                              key={idx}
                              className="flex flex-col gap-2 sm:flex-row sm:items-center"
                            >
                              <Select
                                value={sn.network}
                                items={SOCIAL_PLATFORM_OPTIONS}
                                onValueChange={(value) => {
                                  if (value) handleUpdateSocial(idx, { network: value });
                                }}
                              >
                                <SelectTrigger
                                  className="h-9 w-full shrink-0 sm:w-40"
                                  aria-label={`Social network platform ${idx + 1}`}
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent alignItemWithTrigger={false}>
                                  {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                                    <SelectItem key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <div className="flex flex-1 items-center gap-2">
                                <Input
                                  className="h-9 flex-1"
                                  aria-label={`Social network username ${idx + 1}`}
                                  value={sn.username}
                                  placeholder="Username / Handle"
                                  onChange={(e) =>
                                    handleUpdateSocial(idx, { username: e.target.value })
                                  }
                                />
                                <Tooltip>
                                  <TooltipTrigger
                                    render={
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        className="size-9 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive sm:size-7"
                                        onClick={() =>
                                          setPendingDelete({
                                            kind: "social",
                                            index: idx,
                                            label: sn.username
                                              ? `${sn.network} (${sn.username})`
                                              : sn.network,
                                          })
                                        }
                                        aria-label={`Remove social network ${idx + 1}`}
                                      >
                                        <Trash2 className="size-3.5" />
                                      </Button>
                                    }
                                  />
                                  <TooltipContent>Remove social network</TooltipContent>
                                </Tooltip>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                </Card>

                {/* Custom Connections */}
                <Card size="sm" className="gap-0 py-0 ring-border">
                  <AccordionItem value="connections" className="not-last:border-b-0">
                    <div className="flex items-center gap-2 px-3 py-1.5 sm:px-4">
                      <AccordionTrigger className="min-w-0 flex-1 items-center gap-2 py-1.5 text-sm font-semibold hover:no-underline">
                        <Link2 className="size-4 shrink-0 text-muted-foreground" />
                        <span className="truncate">Custom Connections</span>
                        <Badge variant="outline" className="text-[11px] font-normal tabular-nums">
                          {customConnections.length}
                        </Badge>
                      </AccordionTrigger>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 shrink-0 gap-1 px-2 text-xs text-primary hover:text-primary"
                        onClick={handleAddConnection}
                        aria-label="Add custom connection"
                      >
                        <Plus className="size-3.5" />
                        Add
                      </Button>
                    </div>
                    <AccordionContent className="px-4 pt-0 pb-4">
                      <Separator className="mb-3" />
                      {customConnections.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          No custom connections added.
                        </p>
                      ) : (
                        <div className="flex flex-col gap-2.5">
                          {customConnections.map((conn, idx) => (
                            <div
                              key={idx}
                              className="grid grid-cols-1 gap-2 sm:grid-cols-[7rem_8.5rem_1fr_auto] sm:items-center"
                            >
                              <Input
                                className="h-9"
                                aria-label={`Connection icon ${idx + 1}`}
                                value={conn.fontawesome_icon}
                                placeholder="Icon (e.g. link)"
                                onChange={(e) =>
                                  handleUpdateConnection(idx, { fontawesome_icon: e.target.value })
                                }
                              />
                              <Input
                                className="h-9"
                                aria-label={`Connection label ${idx + 1}`}
                                value={conn.placeholder}
                                placeholder="Label"
                                onChange={(e) =>
                                  handleUpdateConnection(idx, { placeholder: e.target.value })
                                }
                              />
                              <Input
                                className="h-9"
                                type="url"
                                aria-label={`Connection URL ${idx + 1}`}
                                value={conn.url || ""}
                                placeholder="https://..."
                                onChange={(e) =>
                                  handleUpdateConnection(idx, { url: e.target.value })
                                }
                              />
                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-sm"
                                      className="size-9 justify-self-end text-destructive hover:bg-destructive/10 hover:text-destructive sm:size-7"
                                      onClick={() =>
                                        setPendingDelete({
                                          kind: "connection",
                                          index: idx,
                                          label: conn.placeholder || "Custom connection",
                                        })
                                      }
                                      aria-label={`Remove custom connection ${idx + 1}`}
                                    >
                                      <Trash2 className="size-3.5" />
                                    </Button>
                                  }
                                />
                                <TooltipContent>Remove connection</TooltipContent>
                              </Tooltip>
                            </div>
                          ))}
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                </Card>
              </Accordion>

              <SectionEditor
                sections={model.cv.sections || {}}
                onChange={(nextSections) => updateCv({ sections: nextSections })}
              />
            </TabsContent>

            <TabsContent value="Design">
              <Suspense
                fallback={
                  <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                    <Spinner />
                    <span>Loading design editor...</span>
                  </div>
                }
              >
                <DesignEditor model={model} onChange={onChange} />
              </Suspense>
            </TabsContent>

            <TabsContent value="Locale" className="flex flex-col gap-4">
              <LocaleTab locale={localeRecord} onUpdate={updateLocale} />
            </TabsContent>

            <TabsContent value="Settings" className="flex flex-col gap-4">
              <SettingsTab settings={settingsRecord} onUpdate={updateSettings} />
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
