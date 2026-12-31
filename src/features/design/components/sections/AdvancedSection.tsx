import React from "react";
import { SlidersHorizontal } from "lucide-react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DimensionInput } from "@/features/design/components/DimensionInput";
import {
  SettingRow,
  StackedDimension,
  SubSectionHeading,
} from "@/features/design/components/DesignPrimitives";
import { BULLET_OPTIONS, SECTION_TITLE_STYLES } from "@/features/design/constants";
import type { DesignSectionProps } from "@/features/design/designPatch";

export const AdvancedSection: React.FC<DesignSectionProps> = ({ design, defaults, onPatch }) => {
  const currentTitleStyleId = design.section_titles?.type || defaults.section_titles.type;
  const currentTitleStyle =
    SECTION_TITLE_STYLES.find((style) => style.id === currentTitleStyleId) ??
    SECTION_TITLE_STYLES[0];

  return (
    <AccordionItem value="advanced" className="border-b-0">
      <AccordionTrigger className="px-4 py-3 text-xs font-semibold tracking-wider text-foreground uppercase hover:no-underline">
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="size-3.5 text-tab-design" />
          Advanced Styling
        </span>
      </AccordionTrigger>
      <AccordionContent className="px-4 pt-0 pb-4">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col">
            <SubSectionHeading>Section Titles</SubSectionHeading>
            <SettingRow label="Style">
              <div className="flex w-full min-w-0 flex-col items-end gap-1 @sm:w-[220px]">
                <Select
                  value={currentTitleStyle.id}
                  items={SECTION_TITLE_STYLES.map((style) => ({
                    value: style.id,
                    label: style.label,
                  }))}
                  onValueChange={(next) => {
                    if (next) onPatch(["section_titles"], { type: next });
                  }}
                >
                  <SelectTrigger
                    size="sm"
                    aria-label="Section title style"
                    className="w-full text-xs"
                  >
                    <SelectValue>
                      <span className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {currentTitleStyle.glyph}
                        </span>
                        <span>{currentTitleStyle.label}</span>
                      </span>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent align="end" alignItemWithTrigger={false} className="min-w-[260px]">
                    {SECTION_TITLE_STYLES.map((st) => (
                      <SelectItem key={st.id} value={st.id} className="text-xs">
                        <span className="flex items-center gap-2">
                          <span className="w-14 shrink-0 font-mono text-[11px] text-muted-foreground">
                            {st.glyph}
                          </span>
                          <span className="flex flex-col items-start gap-0.5">
                            <span>{st.label}</span>
                            <span className="text-[11px] text-muted-foreground">
                              {st.description}
                            </span>
                          </span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">{currentTitleStyle.description}</p>
              </div>
            </SettingRow>
            <div className="mt-2 grid grid-cols-1 gap-2 @md:grid-cols-2">
              <StackedDimension
                label="Line Thickness"
                value={
                  design.section_titles?.line_thickness || defaults.section_titles.line_thickness
                }
                onChange={(v) => onPatch(["section_titles"], { line_thickness: v })}
              />
              <StackedDimension
                label="Space Above"
                value={design.section_titles?.space_above || defaults.section_titles.space_above}
                onChange={(v) => onPatch(["section_titles"], { space_above: v })}
              />
              <StackedDimension
                label="Space Below"
                value={design.section_titles?.space_below || defaults.section_titles.space_below}
                onChange={(v) => onPatch(["section_titles"], { space_below: v })}
              />
            </div>
          </div>

          <Separator />

          <div>
            <SubSectionHeading>Sections &amp; Entries</SubSectionHeading>
            <SettingRow label="Allow Page Break" htmlFor="design-allow-page-break">
              <Switch
                id="design-allow-page-break"
                checked={Boolean(
                  design.entries?.allow_page_break ?? defaults.entries.allow_page_break,
                )}
                onCheckedChange={(v) => onPatch(["entries"], { allow_page_break: v })}
                className="cursor-pointer"
              />
            </SettingRow>
            <SettingRow label="Space Between Columns">
              <DimensionInput
                label="Space Between Columns"
                value={
                  design.entries?.space_between_columns || defaults.entries.space_between_columns
                }
                onChange={(v) => onPatch(["entries"], { space_between_columns: v })}
              />
            </SettingRow>
            <SettingRow label="Bullet Glyph">
              <ToggleGroup
                variant="outline"
                size="sm"
                spacing={0}
                aria-label="Bullet glyph"
                value={[design.entries?.highlights?.bullet || defaults.entries.highlights.bullet]}
                onValueChange={(next) => {
                  if (next[0]) onPatch(["entries", "highlights"], { bullet: next[0] });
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
                value={
                  design.entries?.highlights?.space_between_bullet_and_text ||
                  defaults.entries.highlights.space_between_bullet_and_text
                }
                onChange={(v) =>
                  onPatch(["entries", "highlights"], { space_between_bullet_and_text: v })
                }
              />
            </SettingRow>
          </div>

          <Separator />

          <div>
            <SubSectionHeading>Links</SubSectionHeading>
            <SettingRow label="Underline" htmlFor="design-links-underline">
              <Switch
                id="design-links-underline"
                checked={Boolean(design.links?.underline ?? defaults.links.underline)}
                onCheckedChange={(v) => onPatch(["links"], { underline: v })}
                className="cursor-pointer"
              />
            </SettingRow>
            <SettingRow label="Show External Link Icon" htmlFor="design-links-ext-icon">
              <Switch
                id="design-links-ext-icon"
                checked={Boolean(
                  design.links?.show_external_link_icon ?? defaults.links.show_external_link_icon,
                )}
                onCheckedChange={(v) => onPatch(["links"], { show_external_link_icon: v })}
                className="cursor-pointer"
              />
            </SettingRow>
          </div>

          <Separator />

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
                  value={design.templates?.footer ?? defaults.templates.footer}
                  onChange={(e) => onPatch(["templates"], { footer: e.target.value })}
                  className="font-mono text-xs"
                />
                <FieldDescription className="text-[11px]">
                  Page footer text. Placeholders: NAME, PAGE_NUMBER, TOTAL_PAGES, CURRENT_DATE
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
                  value={design.templates?.top_note ?? defaults.templates.top_note}
                  onChange={(e) => onPatch(["templates"], { top_note: e.target.value })}
                  className="font-mono text-xs"
                />
                <FieldDescription className="text-[11px]">
                  Text printed above page 1. Placeholders: LAST_UPDATED, CURRENT_DATE
                </FieldDescription>
              </Field>
              <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
                <Field>
                  <FieldLabel
                    htmlFor="design-tpl-single-date"
                    className="text-xs font-normal text-muted-foreground"
                  >
                    Single Date
                  </FieldLabel>
                  <Input
                    id="design-tpl-single-date"
                    value={design.templates?.single_date ?? defaults.templates.single_date}
                    onChange={(e) => onPatch(["templates"], { single_date: e.target.value })}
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
                    value={design.templates?.date_range ?? defaults.templates.date_range}
                    onChange={(e) => onPatch(["templates"], { date_range: e.target.value })}
                    className="font-mono text-xs"
                  />
                  <FieldDescription className="text-[11px]">START_DATE, END_DATE</FieldDescription>
                </Field>
              </div>
            </div>
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
};
