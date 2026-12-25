import React from "react";
import { Palette } from "lucide-react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ColorPickerField } from "@/features/design/components/ColorPickerField";
import type { DesignSectionProps } from "@/features/design/designPatch";

export const ColorsSection: React.FC<DesignSectionProps> = ({ design, onPatch }) => (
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
          onChange={(v) => onPatch(["colors"], { body: v })}
        />
        <ColorPickerField
          label="Name"
          value={design.colors?.name || "rgb(0, 0, 0)"}
          onChange={(v) => onPatch(["colors"], { name: v })}
        />
        <ColorPickerField
          label="Headline"
          value={design.colors?.headline || "rgb(0, 0, 0)"}
          onChange={(v) => onPatch(["colors"], { headline: v })}
        />
        <ColorPickerField
          label="Connections"
          value={design.colors?.connections || "rgb(0, 0, 0)"}
          onChange={(v) => onPatch(["colors"], { connections: v })}
        />
        <ColorPickerField
          label="Section Titles"
          value={design.colors?.section_titles || "rgb(0, 0, 0)"}
          onChange={(v) => onPatch(["colors"], { section_titles: v })}
        />
        <ColorPickerField
          label="Links"
          value={design.colors?.links || "rgb(0, 0, 0)"}
          onChange={(v) => onPatch(["colors"], { links: v })}
        />
        <ColorPickerField
          label="Footer"
          value={design.colors?.footer || "rgb(128, 128, 128)"}
          onChange={(v) => onPatch(["colors"], { footer: v })}
        />
        <ColorPickerField
          label="Top Note"
          value={design.colors?.top_note || "rgb(128, 128, 128)"}
          onChange={(v) => onPatch(["colors"], { top_note: v })}
        />
      </div>
    </AccordionContent>
  </AccordionItem>
);
