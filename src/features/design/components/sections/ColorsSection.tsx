import React from "react";
import { Palette } from "lucide-react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ColorPickerField } from "@/features/design/components/ColorPickerField";
import type { DesignSectionProps } from "@/features/design/designPatch";

export const ColorsSection: React.FC<DesignSectionProps> = ({ design, defaults, onPatch }) => (
  <AccordionItem value="colors" className="border-b-0">
    <AccordionTrigger className="px-4 py-3 text-xs font-semibold tracking-wider text-foreground uppercase hover:no-underline">
      <span className="flex items-center gap-2">
        <Palette className="size-3.5 text-tab-design" />
        Colors
      </span>
    </AccordionTrigger>
    <AccordionContent className="px-4 pt-0 pb-4">
      <div className="flex flex-col">
        <ColorPickerField
          label="Body"
          value={design.colors?.body || defaults.colors.body}
          onChange={(v) => onPatch(["colors"], { body: v })}
        />
        <ColorPickerField
          label="Name"
          value={design.colors?.name || defaults.colors.name}
          onChange={(v) => onPatch(["colors"], { name: v })}
        />
        <ColorPickerField
          label="Headline"
          value={design.colors?.headline || defaults.colors.headline}
          onChange={(v) => onPatch(["colors"], { headline: v })}
        />
        <ColorPickerField
          label="Connections"
          value={design.colors?.connections || defaults.colors.connections}
          onChange={(v) => onPatch(["colors"], { connections: v })}
        />
        <ColorPickerField
          label="Section Titles"
          value={design.colors?.section_titles || defaults.colors.section_titles}
          onChange={(v) => onPatch(["colors"], { section_titles: v })}
        />
        <ColorPickerField
          label="Links"
          value={design.colors?.links || defaults.colors.links}
          onChange={(v) => onPatch(["colors"], { links: v })}
        />
        <ColorPickerField
          label="Footer"
          value={design.colors?.footer || defaults.colors.footer}
          onChange={(v) => onPatch(["colors"], { footer: v })}
        />
        <ColorPickerField
          label="Top Note"
          value={design.colors?.top_note || defaults.colors.top_note}
          onChange={(v) => onPatch(["colors"], { top_note: v })}
        />
      </div>
    </AccordionContent>
  </AccordionItem>
);
