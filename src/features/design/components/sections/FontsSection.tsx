import React from "react";
import { ALargeSmall } from "lucide-react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { FontSelectRow } from "@/features/design/components/FontSelectRow";
import {
  SettingRow,
  StackedDimension,
  SubSectionHeading,
} from "@/features/design/components/DesignPrimitives";
import { TYPOGRAPHY_TOGGLE_FIELDS, formatFieldLabel } from "@/features/design/constants";
import type { DesignSectionProps } from "@/features/design/designPatch";
import { getFontFamilyValue } from "@/features/design/themeDefaults";

export const FontsSection: React.FC<DesignSectionProps> = ({ design, defaults, onPatch }) => {
  const typo = design.typography || {};
  const patchFontFamily = (
    field: "body" | "name" | "headline" | "connections" | "section_titles",
    value: string,
  ) => {
    const rawFamily = typo.font_family;
    if (typeof rawFamily === "string") {
      onPatch(["typography"], {
        font_family: {
          body: rawFamily,
          name: rawFamily,
          headline: rawFamily,
          connections: rawFamily,
          section_titles: rawFamily,
          [field]: value,
        },
      });
      return;
    }
    onPatch(["typography", "font_family"], { [field]: value });
  };

  return (
    <AccordionItem value="fonts" className="border-b-0">
      <AccordionTrigger className="px-4 py-3 text-xs font-semibold tracking-wider text-foreground uppercase hover:no-underline">
        <span className="flex items-center gap-2">
          <ALargeSmall className="size-3.5 text-tab-design" />
          Fonts &amp; Text Style
        </span>
      </AccordionTrigger>
      <AccordionContent className="px-4 pt-0 pb-4">
        <div className="flex flex-col gap-4">
          <div>
            <SubSectionHeading>Font Family</SubSectionHeading>
            <FontSelectRow
              label="Body"
              value={getFontFamilyValue(design, defaults, "body")}
              onChange={(v) => patchFontFamily("body", v)}
            />
            <FontSelectRow
              label="Name"
              value={getFontFamilyValue(design, defaults, "name")}
              onChange={(v) => patchFontFamily("name", v)}
            />
            <FontSelectRow
              label="Headline"
              value={getFontFamilyValue(design, defaults, "headline")}
              onChange={(v) => patchFontFamily("headline", v)}
            />
            <FontSelectRow
              label="Connections"
              value={getFontFamilyValue(design, defaults, "connections")}
              onChange={(v) => patchFontFamily("connections", v)}
            />
            <FontSelectRow
              label="Section Titles"
              value={getFontFamilyValue(design, defaults, "section_titles")}
              onChange={(v) => patchFontFamily("section_titles", v)}
            />
          </div>

          <Separator />

          <div>
            <SubSectionHeading>Font Size</SubSectionHeading>
            <div className="grid grid-cols-1 gap-2 @md:grid-cols-2">
              <StackedDimension
                label="Body"
                value={typo.font_size?.body || defaults.typography.font_size.body}
                onChange={(v) => onPatch(["typography", "font_size"], { body: v })}
              />
              <StackedDimension
                label="Name"
                value={typo.font_size?.name || defaults.typography.font_size.name}
                onChange={(v) => onPatch(["typography", "font_size"], { name: v })}
              />
              <StackedDimension
                label="Headline"
                value={typo.font_size?.headline || defaults.typography.font_size.headline}
                onChange={(v) => onPatch(["typography", "font_size"], { headline: v })}
              />
              <StackedDimension
                label="Connections"
                value={typo.font_size?.connections || defaults.typography.font_size.connections}
                onChange={(v) => onPatch(["typography", "font_size"], { connections: v })}
              />
              <StackedDimension
                label="Section Titles"
                value={
                  typo.font_size?.section_titles || defaults.typography.font_size.section_titles
                }
                onChange={(v) => onPatch(["typography", "font_size"], { section_titles: v })}
              />
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
            <div>
              <SubSectionHeading>Small Caps</SubSectionHeading>
              {TYPOGRAPHY_TOGGLE_FIELDS.map((field) => {
                const toggleId = `design-small-caps-${field}`;
                return (
                  <SettingRow key={field} label={formatFieldLabel(field)} htmlFor={toggleId}>
                    <Switch
                      id={toggleId}
                      checked={Boolean(
                        typo.small_caps?.[field] ?? defaults.typography.small_caps[field],
                      )}
                      onCheckedChange={(v) => onPatch(["typography", "small_caps"], { [field]: v })}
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
                  <SettingRow key={field} label={formatFieldLabel(field)} htmlFor={toggleId}>
                    <Switch
                      id={toggleId}
                      checked={Boolean(typo.bold?.[field] ?? defaults.typography.bold[field])}
                      onCheckedChange={(v) => onPatch(["typography", "bold"], { [field]: v })}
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
  );
};
