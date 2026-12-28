import React from "react";
import { FileText } from "lucide-react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  SettingRow,
  StackedDimension,
  SubSectionHeading,
} from "@/features/design/components/DesignPrimitives";
import type { DesignSectionProps } from "@/features/design/designPatch";

export const PageSection: React.FC<DesignSectionProps> = ({ design, defaults, onPatch }) => {
  const currentPageSize =
    design.page?.size || (design.page_size === "a4" ? "a4" : defaults.page.size);

  return (
    <AccordionItem value="page" className="border-b-0">
      <AccordionTrigger className="px-4 py-3 text-xs font-semibold tracking-wider text-foreground uppercase hover:no-underline">
        <span className="flex items-center gap-2">
          <FileText className="size-3.5 text-tab-design" />
          Page
        </span>
      </AccordionTrigger>
      <AccordionContent className="px-4 pt-0 pb-4">
        <div className="flex flex-col gap-4">
          <SettingRow label="Page Size">
            <ToggleGroup
              variant="outline"
              size="sm"
              spacing={0}
              aria-label="Page size"
              value={[currentPageSize]}
              onValueChange={(next) => {
                if (next[0]) onPatch(["page"], { size: next[0] });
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
            <div className="grid grid-cols-1 gap-2 @md:grid-cols-2">
              <StackedDimension
                label="Top"
                value={design.page?.top_margin || defaults.page.top_margin}
                onChange={(val) => onPatch(["page"], { top_margin: val })}
              />
              <StackedDimension
                label="Bottom"
                value={design.page?.bottom_margin || defaults.page.bottom_margin}
                onChange={(val) => onPatch(["page"], { bottom_margin: val })}
              />
              <StackedDimension
                label="Left"
                value={design.page?.left_margin || defaults.page.left_margin}
                onChange={(val) => onPatch(["page"], { left_margin: val })}
              />
              <StackedDimension
                label="Right"
                value={design.page?.right_margin || defaults.page.right_margin}
                onChange={(val) => onPatch(["page"], { right_margin: val })}
              />
            </div>
          </div>

          <div>
            <SettingRow label="Show Footer" htmlFor="design-show-footer">
              <Switch
                id="design-show-footer"
                checked={Boolean(design.page?.show_footer ?? defaults.page.show_footer)}
                onCheckedChange={(v) => onPatch(["page"], { show_footer: v })}
                className="cursor-pointer"
              />
            </SettingRow>
            <SettingRow label="Show Top Note" htmlFor="design-show-top-note">
              <Switch
                id="design-show-top-note"
                checked={Boolean(design.page?.show_top_note ?? defaults.page.show_top_note)}
                onCheckedChange={(v) => onPatch(["page"], { show_top_note: v })}
                className="cursor-pointer"
              />
            </SettingRow>
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
};
