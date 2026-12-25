import React from "react";
import {
  ALargeSmall,
  ChevronLeft,
  ChevronRight,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  FileText,
  LayoutTemplate,
  Link2,
  Palette,
  SlidersHorizontal,
  Type,
} from "lucide-react";
import type { RenderCVFormModel } from "../../utils/yamlAdapter";
import { THEME_OPTIONS, FONT_OPTIONS } from "../../config/options";
import { getPreviewFontFamily, loadPreviewFonts } from "../../config/fonts";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DimensionInput } from "./DimensionInput";
import { ColorPickerField } from "./ColorPickerField";

interface DesignEditorProps {
  model: RenderCVFormModel;
  onChange: (updated: RenderCVFormModel) => void;
}

const BULLET_OPTIONS = [
  { glyph: "●", label: "Large Bullet" },
  { glyph: "•", label: "Bullet" },
  { glyph: "◦", label: "Hollow Bullet" },
  { glyph: "-", label: "Dash" },
  { glyph: "◆", label: "Diamond" },
  { glyph: "★", label: "Star" },
  { glyph: "■", label: "Square" },
  { glyph: "—", label: "Em Dash" },
  { glyph: "○", label: "Circle" },
] as const;

const SECTION_TITLE_STYLES = [
  { id: "with_partial_line", label: "T —", description: "Partial underline" },
  { id: "with_full_line", label: "T ___", description: "Full underline" },
  { id: "without_line", label: "T", description: "No line" },
  { id: "centered_with_partial_line", label: "— T —", description: "Centered with partial line" },
  {
    id: "centered_with_centered_partial_line",
    label: "Centered —",
    description: "Centered with centered partial line",
  },
  { id: "centered_with_full_line", label: "___ T ___", description: "Centered with full line" },
  { id: "centered_without_line", label: "Centered", description: "Centered without line" },
] as const;

const TYPOGRAPHY_TOGGLE_FIELDS = ["name", "headline", "connections", "section_titles"] as const;

function formatFieldLabel(field: string): string {
  return field.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

interface SettingRowProps {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}

const SettingRow: React.FC<SettingRowProps> = ({ label, htmlFor, children }) => (
  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border py-2 last:border-b-0">
    {htmlFor ? (
      <Label htmlFor={htmlFor} className="text-[13px] font-normal text-muted-foreground">
        {label}
      </Label>
    ) : (
      <span className="text-[13px] text-muted-foreground">{label}</span>
    )}
    {children}
  </div>
);

interface StackedDimensionProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
}

const StackedDimension: React.FC<StackedDimensionProps> = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-2.5 py-1.5">
    <span className="text-xs text-muted-foreground truncate">{label}</span>
    <DimensionInput label={label} value={value} onChange={onChange} />
  </div>
);

const SubSectionHeading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
    {children}
  </h4>
);

export const DesignEditor: React.FC<DesignEditorProps> = ({ model, onChange }) => {
  React.useEffect(() => {
    loadPreviewFonts();
  }, []);

  const design = (model.design || {}) as Record<string, any>;

  const update = (patch: Record<string, any>) => {
    onChange({
      ...model,
      design: {
        ...model.design,
        ...patch,
      },
    });
  };

  const updateDeep = (key: string, patch: Record<string, any>) => {
    onChange({
      ...model,
      design: {
        ...model.design,
        [key]: {
          ...(model.design as any)?.[key],
          ...patch,
        },
      },
    });
  };

  const updateTypography = (patch: Record<string, any>) => {
    updateDeep("typography", patch);
  };

  const updateConnections = (patch: Record<string, any>) => {
    updateDeep("header", {
      connections: {
        ...design.header?.connections,
        ...patch,
      },
    });
  };

  const updateHighlights = (patch: Record<string, any>) => {
    updateDeep("entries", {
      highlights: {
        ...design.entries?.highlights,
        ...patch,
      },
    });
  };

  const updateTypographySub = (
    subKey: "bold" | "small_caps" | "font_family" | "font_size",
    patch: Record<string, any>,
  ) => {
    const currentTypo = (model.design as any)?.typography || {};
    onChange({
      ...model,
      design: {
        ...model.design,
        typography: {
          ...currentTypo,
          [subKey]: {
            ...currentTypo[subKey],
            ...patch,
          },
        },
      },
    });
  };

  // Theme selector
  const currentTheme = String(design.theme || "classic");
  const currentThemeIdx = Math.max(
    0,
    THEME_OPTIONS.findIndex((t) => t.value === currentTheme),
  );
  const currentThemeOption = THEME_OPTIONS[currentThemeIdx];

  const handlePrevTheme = () => {
    const prevIdx = (currentThemeIdx - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length;
    update({ theme: THEME_OPTIONS[prevIdx].value });
  };

  const handleNextTheme = () => {
    const nextIdx = (currentThemeIdx + 1) % THEME_OPTIONS.length;
    update({ theme: THEME_OPTIONS[nextIdx].value });
  };

  const typo = design.typography || {};
  const currentPageSize = design.page?.size || (design.page_size === "a4" ? "a4" : "us-letter");

  const renderFontSelect = (label: string, val: string, onSet: (v: string) => void) => {
    const idx = Math.max(
      0,
      FONT_OPTIONS.findIndex((f) => f.value === val),
    );
    const activeFont = FONT_OPTIONS[idx]?.value || val || "Source Sans 3";

    return (
      <SettingRow label={label}>
        <ButtonGroup aria-label={`${label} font selector`} className="shrink-0">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="size-7"
            aria-label={`Previous ${label} font`}
            onClick={() => {
              const prev = (idx - 1 + FONT_OPTIONS.length) % FONT_OPTIONS.length;
              onSet(FONT_OPTIONS[prev].value);
            }}
          >
            <ChevronLeft className="size-3.5" />
          </Button>
          <Select
            value={activeFont}
            onValueChange={(next) => {
              if (next) onSet(next);
            }}
          >
            <SelectTrigger
              size="sm"
              aria-label={`${label} font family`}
              className="w-[140px] text-xs sm:w-[155px]"
            >
              <SelectValue>
                <span style={{ fontFamily: getPreviewFontFamily(activeFont) }}>{activeFont}</span>
              </SelectValue>
            </SelectTrigger>
            <SelectContent align="end" alignItemWithTrigger={false} className="min-w-[230px]">
              {FONT_OPTIONS.map((font) => {
                const suffix = font.label.startsWith(font.value)
                  ? font.label.slice(font.value.length).trim()
                  : "";
                return (
                  <SelectItem key={font.value} value={font.value} className="text-xs">
                    <span className="flex items-baseline gap-1.5">
                      <span style={{ fontFamily: getPreviewFontFamily(font.value) }}>
                        {font.value}
                      </span>
                      {suffix ? (
                        <span className="font-sans text-[11px] text-muted-foreground">
                          {suffix}
                        </span>
                      ) : null}
                    </span>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="size-7"
            aria-label={`Next ${label} font`}
            onClick={() => {
              const next = (idx + 1) % FONT_OPTIONS.length;
              onSet(FONT_OPTIONS[next].value);
            }}
          >
            <ChevronRight className="size-3.5" />
          </Button>
        </ButtonGroup>
      </SettingRow>
    );
  };

  return (
    <TooltipProvider delay={300}>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 pb-6">
        {/* Theme Selector Card */}
        <Card size="sm">
          <CardContent className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Theme
                </span>
                <Badge variant="secondary" className="text-[11px] font-medium">
                  {currentThemeIdx + 1} / {THEME_OPTIONS.length}
                </Badge>
              </div>
              <ButtonGroup aria-label="Theme selector">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  className="size-7"
                  onClick={handlePrevTheme}
                  aria-label="Previous theme"
                >
                  <ChevronLeft className="size-3.5" />
                </Button>
                <Select
                  value={currentTheme}
                  onValueChange={(next) => {
                    if (next) update({ theme: next });
                  }}
                >
                  <SelectTrigger
                    size="sm"
                    aria-label="Select theme"
                    className="min-w-[170px] text-xs font-semibold"
                  >
                    <SelectValue>{currentThemeOption?.label || currentTheme}</SelectValue>
                  </SelectTrigger>
                  <SelectContent
                    align="center"
                    alignItemWithTrigger={false}
                    className="min-w-[220px]"
                  >
                    {THEME_OPTIONS.map((t) => (
                      <SelectItem key={t.value} value={t.value} className="text-xs">
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  className="size-7"
                  onClick={handleNextTheme}
                  aria-label="Next theme"
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </ButtonGroup>
            </div>
            {currentThemeOption?.description && (
              <p className="text-xs text-muted-foreground">{currentThemeOption.description}</p>
            )}
          </CardContent>
        </Card>

        {/* Grouped Design Accordions */}
        <Card size="sm" className="py-0">
          <Accordion
            multiple
            defaultValue={["page", "colors", "typography"]}
            className="divide-y divide-border"
          >
            {/* 1. Page */}
            <AccordionItem value="page" className="border-b-0 px-4">
              <AccordionTrigger className="py-3 text-xs font-semibold uppercase tracking-wider text-foreground hover:no-underline">
                <span className="flex items-center gap-2">
                  <FileText className="size-3.5 text-muted-foreground" />
                  Page
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <div className="flex flex-col gap-3">
                  <SettingRow label="Page Size">
                    <ToggleGroup
                      variant="outline"
                      size="sm"
                      spacing={0}
                      aria-label="Page size"
                      value={[currentPageSize]}
                      onValueChange={(next) => {
                        if (next[0]) updateDeep("page", { size: next[0] });
                      }}
                    >
                      <ToggleGroupItem value="a4" className="px-2.5 text-xs">
                        A4
                      </ToggleGroupItem>
                      <ToggleGroupItem value="us-letter" className="px-2.5 text-xs">
                        US Letter
                      </ToggleGroupItem>
                    </ToggleGroup>
                  </SettingRow>

                  <div>
                    <SubSectionHeading>Margins</SubSectionHeading>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <StackedDimension
                        label="Top"
                        value={design.page?.top_margin || "0.4in"}
                        onChange={(val) => updateDeep("page", { top_margin: val })}
                      />
                      <StackedDimension
                        label="Bottom"
                        value={design.page?.bottom_margin || "0.4in"}
                        onChange={(val) => updateDeep("page", { bottom_margin: val })}
                      />
                      <StackedDimension
                        label="Left"
                        value={design.page?.left_margin || "0.5in"}
                        onChange={(val) => updateDeep("page", { left_margin: val })}
                      />
                      <StackedDimension
                        label="Right"
                        value={design.page?.right_margin || "0.5in"}
                        onChange={(val) => updateDeep("page", { right_margin: val })}
                      />
                    </div>
                  </div>

                  <div>
                    <SettingRow label="Show Footer" htmlFor="design-show-footer">
                      <Switch
                        id="design-show-footer"
                        checked={Boolean(design.page?.show_footer ?? false)}
                        onCheckedChange={(v) => updateDeep("page", { show_footer: v })}
                        className="cursor-pointer"
                      />
                    </SettingRow>
                    <SettingRow label="Show Top Note" htmlFor="design-show-top-note">
                      <Switch
                        id="design-show-top-note"
                        checked={Boolean(design.page?.show_top_note ?? false)}
                        onCheckedChange={(v) => updateDeep("page", { show_top_note: v })}
                        className="cursor-pointer"
                      />
                    </SettingRow>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* 2. Colors */}
            <AccordionItem value="colors" className="border-b-0 px-4">
              <AccordionTrigger className="py-3 text-xs font-semibold uppercase tracking-wider text-foreground hover:no-underline">
                <span className="flex items-center gap-2">
                  <Palette className="size-3.5 text-muted-foreground" />
                  Colors
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <div className="flex flex-col">
                  <ColorPickerField
                    label="Body"
                    value={design.colors?.body || "rgb(0, 0, 0)"}
                    onChange={(v) => updateDeep("colors", { body: v })}
                  />
                  <ColorPickerField
                    label="Name"
                    value={design.colors?.name || "rgb(0, 0, 0)"}
                    onChange={(v) => updateDeep("colors", { name: v })}
                  />
                  <ColorPickerField
                    label="Headline"
                    value={design.colors?.headline || "rgb(0, 0, 0)"}
                    onChange={(v) => updateDeep("colors", { headline: v })}
                  />
                  <ColorPickerField
                    label="Connections"
                    value={design.colors?.connections || "rgb(0, 0, 0)"}
                    onChange={(v) => updateDeep("colors", { connections: v })}
                  />
                  <ColorPickerField
                    label="Section Titles"
                    value={design.colors?.section_titles || "rgb(0, 0, 0)"}
                    onChange={(v) => updateDeep("colors", { section_titles: v })}
                  />
                  <ColorPickerField
                    label="Links"
                    value={design.colors?.links || "rgb(0, 0, 0)"}
                    onChange={(v) => updateDeep("colors", { links: v })}
                  />
                  <ColorPickerField
                    label="Footer"
                    value={design.colors?.footer || "rgb(128, 128, 128)"}
                    onChange={(v) => updateDeep("colors", { footer: v })}
                  />
                  <ColorPickerField
                    label="Top Note"
                    value={design.colors?.top_note || "rgb(128, 128, 128)"}
                    onChange={(v) => updateDeep("colors", { top_note: v })}
                  />
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* 3. Typography */}
            <AccordionItem value="typography" className="border-b-0 px-4">
              <AccordionTrigger className="py-3 text-xs font-semibold uppercase tracking-wider text-foreground hover:no-underline">
                <span className="flex items-center gap-2">
                  <Type className="size-3.5 text-muted-foreground" />
                  Typography
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <div className="flex flex-col">
                  <SettingRow label="Line Spacing">
                    <DimensionInput
                      label="Line Spacing"
                      value={typo.line_spacing || "0.6em"}
                      onChange={(v) => updateTypography({ line_spacing: v })}
                    />
                  </SettingRow>
                  <SettingRow label="Alignment">
                    <ToggleGroup
                      variant="outline"
                      size="sm"
                      spacing={0}
                      aria-label="Typography alignment"
                      value={[typo.alignment || "justified"]}
                      onValueChange={(next) => {
                        if (next[0]) updateTypography({ alignment: next[0] });
                      }}
                    >
                      {[
                        {
                          id: "left",
                          icon: <AlignLeft className="size-3.5" />,
                          label: "Left",
                          tip: "Left align",
                        },
                        {
                          id: "justified",
                          icon: <AlignJustify className="size-3.5" />,
                          label: "Justify",
                          tip: "Justified with hyphenation",
                        },
                        {
                          id: "justified-with-no-hyphenation",
                          icon: null,
                          label: "No-hyphen",
                          tip: "Justified without hyphenation",
                        },
                      ].map((align) => (
                        <Tooltip key={align.id}>
                          <TooltipTrigger
                            render={
                              <ToggleGroupItem value={align.id} className="px-2 text-xs">
                                {align.icon}
                                {align.label}
                              </ToggleGroupItem>
                            }
                          />
                          <TooltipContent>{align.tip}</TooltipContent>
                        </Tooltip>
                      ))}
                    </ToggleGroup>
                  </SettingRow>
                  <SettingRow label="Date / Location Alignment">
                    <ToggleGroup
                      variant="outline"
                      size="sm"
                      spacing={0}
                      aria-label="Date and location alignment"
                      value={[typo.date_and_location_column_alignment || "right"]}
                      onValueChange={(next) => {
                        if (next[0]) {
                          updateTypography({ date_and_location_column_alignment: next[0] });
                        }
                      }}
                    >
                      {(["left", "center", "right"] as const).map((pos) => (
                        <Tooltip key={pos}>
                          <TooltipTrigger
                            render={
                              <ToggleGroupItem
                                value={pos}
                                aria-label={`Align date and location ${pos}`}
                                className="px-2"
                              >
                                {pos === "left" && <AlignLeft className="size-3.5" />}
                                {pos === "center" && <AlignCenter className="size-3.5" />}
                                {pos === "right" && <AlignRight className="size-3.5" />}
                              </ToggleGroupItem>
                            }
                          />
                          <TooltipContent className="capitalize">{pos}</TooltipContent>
                        </Tooltip>
                      ))}
                    </ToggleGroup>
                  </SettingRow>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* 4. Font Family & Size */}
            <AccordionItem value="fonts" className="border-b-0 px-4">
              <AccordionTrigger className="py-3 text-xs font-semibold uppercase tracking-wider text-foreground hover:no-underline">
                <span className="flex items-center gap-2">
                  <ALargeSmall className="size-3.5 text-muted-foreground" />
                  Fonts &amp; Text Style
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <div className="flex flex-col gap-4">
                  <div>
                    <SubSectionHeading>Font Family</SubSectionHeading>
                    {renderFontSelect("Body", typo.font_family?.body || "Roboto", (v) =>
                      updateTypographySub("font_family", { body: v }),
                    )}
                    {renderFontSelect("Name", typo.font_family?.name || "Roboto", (v) =>
                      updateTypographySub("font_family", { name: v }),
                    )}
                    {renderFontSelect("Headline", typo.font_family?.headline || "Roboto", (v) =>
                      updateTypographySub("font_family", { headline: v }),
                    )}
                    {renderFontSelect(
                      "Connections",
                      typo.font_family?.connections || "Roboto",
                      (v) => updateTypographySub("font_family", { connections: v }),
                    )}
                    {renderFontSelect(
                      "Section Titles",
                      typo.font_family?.section_titles || "Roboto",
                      (v) => updateTypographySub("font_family", { section_titles: v }),
                    )}
                  </div>

                  <Separator />

                  <div>
                    <SubSectionHeading>Font Size</SubSectionHeading>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <StackedDimension
                        label="Body"
                        value={typo.font_size?.body || "10pt"}
                        onChange={(v) => updateTypographySub("font_size", { body: v })}
                      />
                      <StackedDimension
                        label="Name"
                        value={typo.font_size?.name || "14pt"}
                        onChange={(v) => updateTypographySub("font_size", { name: v })}
                      />
                      <StackedDimension
                        label="Headline"
                        value={typo.font_size?.headline || "10pt"}
                        onChange={(v) => updateTypographySub("font_size", { headline: v })}
                      />
                      <StackedDimension
                        label="Connections"
                        value={typo.font_size?.connections || "10pt"}
                        onChange={(v) => updateTypographySub("font_size", { connections: v })}
                      />
                      <StackedDimension
                        label="Section Titles"
                        value={typo.font_size?.section_titles || "1.2em"}
                        onChange={(v) => updateTypographySub("font_size", { section_titles: v })}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <SubSectionHeading>Small Caps</SubSectionHeading>
                      {TYPOGRAPHY_TOGGLE_FIELDS.map((field) => {
                        const toggleId = `design-small-caps-${field}`;
                        return (
                          <SettingRow
                            key={field}
                            label={formatFieldLabel(field)}
                            htmlFor={toggleId}
                          >
                            <Switch
                              id={toggleId}
                              checked={Boolean(typo.small_caps?.[field] ?? false)}
                              onCheckedChange={(v) =>
                                updateTypographySub("small_caps", { [field]: v })
                              }
                              className="cursor-pointer"
                            />
                          </SettingRow>
                        );
                      })}
                    </div>
                    <div>
                      <SubSectionHeading>Bold</SubSectionHeading>
                      {TYPOGRAPHY_TOGGLE_FIELDS.map((field) => {
                        const toggleId = `design-bold-${field}`;
                        return (
                          <SettingRow
                            key={field}
                            label={formatFieldLabel(field)}
                            htmlFor={toggleId}
                          >
                            <Switch
                              id={toggleId}
                              checked={Boolean(
                                typo.bold?.[field] ??
                                (field === "name" || field === "section_titles"),
                              )}
                              onCheckedChange={(v) => updateTypographySub("bold", { [field]: v })}
                              className="cursor-pointer"
                            />
                          </SettingRow>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* 5. Header & Connections */}
            <AccordionItem value="header" className="border-b-0 px-4">
              <AccordionTrigger className="py-3 text-xs font-semibold uppercase tracking-wider text-foreground hover:no-underline">
                <span className="flex items-center gap-2">
                  <LayoutTemplate className="size-3.5 text-muted-foreground" />
                  Header &amp; Connections
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-3">
                    <SettingRow label="Alignment">
                      <ToggleGroup
                        variant="outline"
                        size="sm"
                        spacing={0}
                        aria-label="Header alignment"
                        value={[design.header?.alignment || "center"]}
                        onValueChange={(next) => {
                          if (next[0]) updateDeep("header", { alignment: next[0] });
                        }}
                      >
                        {(["left", "center", "right"] as const).map((align) => (
                          <Tooltip key={align}>
                            <TooltipTrigger
                              render={
                                <ToggleGroupItem
                                  value={align}
                                  aria-label={`Header align ${align}`}
                                  className="px-2"
                                >
                                  {align === "left" && <AlignLeft className="size-3.5" />}
                                  {align === "center" && <AlignCenter className="size-3.5" />}
                                  {align === "right" && <AlignRight className="size-3.5" />}
                                </ToggleGroupItem>
                              }
                            />
                            <TooltipContent className="capitalize">{align}</TooltipContent>
                          </Tooltip>
                        ))}
                      </ToggleGroup>
                    </SettingRow>

                    <SettingRow label="Photo Position">
                      <ToggleGroup
                        variant="outline"
                        size="sm"
                        spacing={0}
                        aria-label="Photo position"
                        value={[design.header?.photo_position || "left"]}
                        onValueChange={(next) => {
                          if (next[0]) updateDeep("header", { photo_position: next[0] });
                        }}
                      >
                        <ToggleGroupItem value="left" className="px-2.5 text-xs">
                          Left
                        </ToggleGroupItem>
                        <ToggleGroupItem value="right" className="px-2.5 text-xs">
                          Right
                        </ToggleGroupItem>
                      </ToggleGroup>
                    </SettingRow>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <StackedDimension
                        label="Photo Width"
                        value={design.header?.photo_width || "3.5cm"}
                        onChange={(v) => updateDeep("header", { photo_width: v })}
                      />
                      <StackedDimension
                        label="Photo Space Left"
                        value={design.header?.photo_space_left || "0.4cm"}
                        onChange={(v) => updateDeep("header", { photo_space_left: v })}
                      />
                      <StackedDimension
                        label="Photo Space Right"
                        value={design.header?.photo_space_right || "0.4cm"}
                        onChange={(v) => updateDeep("header", { photo_space_right: v })}
                      />
                      <StackedDimension
                        label="Below Name"
                        value={design.header?.space_below_name || "0.25cm"}
                        onChange={(v) => updateDeep("header", { space_below_name: v })}
                      />
                      <StackedDimension
                        label="Below Headline"
                        value={design.header?.space_below_headline || "0.3cm"}
                        onChange={(v) => updateDeep("header", { space_below_headline: v })}
                      />
                      <StackedDimension
                        label="Below Connections"
                        value={design.header?.space_below_connections || "0.5cm"}
                        onChange={(v) => updateDeep("header", { space_below_connections: v })}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <SubSectionHeading>Connections</SubSectionHeading>
                    <SettingRow label="Phone Format">
                      <ToggleGroup
                        variant="outline"
                        size="sm"
                        spacing={0}
                        aria-label="Phone format"
                        value={[design.header?.connections?.phone_number_format || "national"]}
                        onValueChange={(next) => {
                          if (next[0]) updateConnections({ phone_number_format: next[0] });
                        }}
                      >
                        <ToggleGroupItem value="national" className="px-2.5 text-xs">
                          National
                        </ToggleGroupItem>
                        <ToggleGroupItem value="international" className="px-2.5 text-xs">
                          International
                        </ToggleGroupItem>
                        <ToggleGroupItem value="e164" className="px-2.5 text-xs">
                          E.164
                        </ToggleGroupItem>
                      </ToggleGroup>
                    </SettingRow>
                    <SettingRow label="Hyperlink" htmlFor="design-conn-hyperlink">
                      <Switch
                        id="design-conn-hyperlink"
                        checked={Boolean(design.header?.connections?.hyperlink ?? true)}
                        onCheckedChange={(v) => updateConnections({ hyperlink: v })}
                        className="cursor-pointer"
                      />
                    </SettingRow>
                    <SettingRow label="Show Icons" htmlFor="design-conn-icons">
                      <Switch
                        id="design-conn-icons"
                        checked={Boolean(design.header?.connections?.show_icons ?? true)}
                        onCheckedChange={(v) => updateConnections({ show_icons: v })}
                        className="cursor-pointer"
                      />
                    </SettingRow>
                    <SettingRow
                      label="Display URLs Instead of Usernames"
                      htmlFor="design-conn-urls"
                    >
                      <Switch
                        id="design-conn-urls"
                        checked={Boolean(
                          design.header?.connections?.display_urls_instead_of_usernames ?? false,
                        )}
                        onCheckedChange={(v) =>
                          updateConnections({ display_urls_instead_of_usernames: v })
                        }
                        className="cursor-pointer"
                      />
                    </SettingRow>
                    <SettingRow label="Separator" htmlFor="design-conn-separator">
                      <Input
                        id="design-conn-separator"
                        value={design.header?.connections?.separator ?? "|"}
                        onChange={(e) => updateConnections({ separator: e.target.value })}
                        className="h-7 w-14 text-center font-mono text-xs"
                      />
                    </SettingRow>
                    <SettingRow label="Space Between Connections">
                      <DimensionInput
                        label="Space Between Connections"
                        value={design.header?.connections?.space_between_connections || "0.5cm"}
                        onChange={(v) => updateConnections({ space_between_connections: v })}
                      />
                    </SettingRow>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* 6. Links */}
            <AccordionItem value="links" className="border-b-0 px-4">
              <AccordionTrigger className="py-3 text-xs font-semibold uppercase tracking-wider text-foreground hover:no-underline">
                <span className="flex items-center gap-2">
                  <Link2 className="size-3.5 text-muted-foreground" />
                  Links
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <SettingRow label="Underline" htmlFor="design-links-underline">
                  <Switch
                    id="design-links-underline"
                    checked={Boolean(design.links?.underline ?? true)}
                    onCheckedChange={(v) => updateDeep("links", { underline: v })}
                    className="cursor-pointer"
                  />
                </SettingRow>
                <SettingRow label="Show External Link Icon" htmlFor="design-links-ext-icon">
                  <Switch
                    id="design-links-ext-icon"
                    checked={Boolean(design.links?.show_external_link_icon ?? false)}
                    onCheckedChange={(v) => updateDeep("links", { show_external_link_icon: v })}
                    className="cursor-pointer"
                  />
                </SettingRow>
              </AccordionContent>
            </AccordionItem>

            {/* 7. Advanced Styling */}
            <AccordionItem value="advanced" className="border-b-0 px-4">
              <AccordionTrigger className="py-3 text-xs font-semibold uppercase tracking-wider text-foreground hover:no-underline">
                <span className="flex items-center gap-2">
                  <SlidersHorizontal className="size-3.5 text-muted-foreground" />
                  Advanced Styling
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <div className="flex flex-col gap-4">
                  {/* Section Titles */}
                  <div className="flex flex-col gap-2">
                    <SubSectionHeading>Section Titles</SubSectionHeading>
                    <SettingRow label="Style">
                      <ToggleGroup
                        variant="outline"
                        size="sm"
                        spacing={0}
                        aria-label="Section title style"
                        value={[design.section_titles?.type || "with_partial_line"]}
                        onValueChange={(next) => {
                          if (next[0]) updateDeep("section_titles", { type: next[0] });
                        }}
                        className="flex-wrap"
                      >
                        {SECTION_TITLE_STYLES.map((st) => (
                          <Tooltip key={st.id}>
                            <TooltipTrigger
                              render={
                                <ToggleGroupItem value={st.id} className="px-2 text-xs">
                                  {st.label}
                                </ToggleGroupItem>
                              }
                            />
                            <TooltipContent>{st.description}</TooltipContent>
                          </Tooltip>
                        ))}
                      </ToggleGroup>
                    </SettingRow>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <StackedDimension
                        label="Line Thickness"
                        value={design.section_titles?.line_thickness || "0.5pt"}
                        onChange={(v) => updateDeep("section_titles", { line_thickness: v })}
                      />
                      <StackedDimension
                        label="Space Above"
                        value={design.section_titles?.space_above || "0.5cm"}
                        onChange={(v) => updateDeep("section_titles", { space_above: v })}
                      />
                      <StackedDimension
                        label="Space Below"
                        value={design.section_titles?.space_below || "0.2cm"}
                        onChange={(v) => updateDeep("section_titles", { space_below: v })}
                      />
                    </div>
                  </div>

                  <Separator />

                  {/* Sections & Entries */}
                  <div>
                    <SubSectionHeading>Sections &amp; Entries</SubSectionHeading>
                    <SettingRow label="Allow Page Break" htmlFor="design-allow-page-break">
                      <Switch
                        id="design-allow-page-break"
                        checked={Boolean(design.entries?.allow_page_break ?? true)}
                        onCheckedChange={(v) => updateDeep("entries", { allow_page_break: v })}
                        className="cursor-pointer"
                      />
                    </SettingRow>
                    <SettingRow label="Space Between Columns">
                      <DimensionInput
                        label="Space Between Columns"
                        value={design.entries?.space_between_columns || "0.1cm"}
                        onChange={(v) => updateDeep("entries", { space_between_columns: v })}
                      />
                    </SettingRow>
                    <SettingRow label="Bullet Glyph">
                      <ToggleGroup
                        variant="outline"
                        size="sm"
                        spacing={0}
                        aria-label="Bullet glyph"
                        value={[design.entries?.highlights?.bullet || "•"]}
                        onValueChange={(next) => {
                          if (next[0]) updateHighlights({ bullet: next[0] });
                        }}
                      >
                        {BULLET_OPTIONS.map((b) => (
                          <Tooltip key={b.glyph}>
                            <TooltipTrigger
                              render={
                                <ToggleGroupItem
                                  value={b.glyph}
                                  aria-label={`${b.label} bullet`}
                                  className="px-2 text-sm"
                                >
                                  {b.glyph}
                                </ToggleGroupItem>
                              }
                            />
                            <TooltipContent>{b.label}</TooltipContent>
                          </Tooltip>
                        ))}
                      </ToggleGroup>
                    </SettingRow>
                    <SettingRow label="Space Between Bullet & Text">
                      <DimensionInput
                        label="Space Between Bullet & Text"
                        value={design.entries?.highlights?.space_between_bullet_and_text || "0.3em"}
                        onChange={(v) => updateHighlights({ space_between_bullet_and_text: v })}
                      />
                    </SettingRow>
                  </div>

                  <Separator />

                  {/* Templates */}
                  <div>
                    <SubSectionHeading>Templates</SubSectionHeading>
                    <div className="flex flex-col gap-3">
                      <Field>
                        <FieldLabel
                          htmlFor="design-tpl-footer"
                          className="text-xs font-normal text-muted-foreground"
                        >
                          Footer
                        </FieldLabel>
                        <Input
                          id="design-tpl-footer"
                          value={design.templates?.footer || "*NAME -- PAGE_NUMBER/TOTAL_PAGES*"}
                          onChange={(e) => updateDeep("templates", { footer: e.target.value })}
                          className="font-mono text-xs"
                        />
                        <FieldDescription className="text-[11px]">
                          Placeholders: NAME, PAGE_NUMBER, TOTAL_PAGES, CURRENT_DATE
                        </FieldDescription>
                      </Field>
                      <Field>
                        <FieldLabel
                          htmlFor="design-tpl-top-note"
                          className="text-xs font-normal text-muted-foreground"
                        >
                          Top Note
                        </FieldLabel>
                        <Input
                          id="design-tpl-top-note"
                          value={design.templates?.top_note || "*LAST_UPDATED CURRENT_DATE*"}
                          onChange={(e) => updateDeep("templates", { top_note: e.target.value })}
                          className="font-mono text-xs"
                        />
                        <FieldDescription className="text-[11px]">
                          Placeholders: LAST_UPDATED, CURRENT_DATE
                        </FieldDescription>
                      </Field>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field>
                          <FieldLabel
                            htmlFor="design-tpl-single-date"
                            className="text-xs font-normal text-muted-foreground"
                          >
                            Single Date
                          </FieldLabel>
                          <Input
                            id="design-tpl-single-date"
                            value={design.templates?.single_date || "MONTH_ABBREVIATION YEAR"}
                            onChange={(e) =>
                              updateDeep("templates", { single_date: e.target.value })
                            }
                            className="font-mono text-xs"
                          />
                          <FieldDescription className="text-[11px]">
                            MONTH_NAME, MONTH_ABBREVIATION, YEAR
                          </FieldDescription>
                        </Field>
                        <Field>
                          <FieldLabel
                            htmlFor="design-tpl-date-range"
                            className="text-xs font-normal text-muted-foreground"
                          >
                            Date Range
                          </FieldLabel>
                          <Input
                            id="design-tpl-date-range"
                            value={design.templates?.date_range || "START_DATE – END_DATE"}
                            onChange={(e) =>
                              updateDeep("templates", { date_range: e.target.value })
                            }
                            className="font-mono text-xs"
                          />
                          <FieldDescription className="text-[11px]">
                            START_DATE, END_DATE
                          </FieldDescription>
                        </Field>
                      </div>
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </Card>
      </div>
    </TooltipProvider>
  );
};
