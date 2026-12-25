import React from "react";
import { Link2 } from "lucide-react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Switch } from "@/components/ui/switch";
import { SettingRow } from "@/features/design/components/DesignPrimitives";
import type { DesignSectionProps } from "@/features/design/designPatch";

export const LinksSection: React.FC<DesignSectionProps> = ({ design, defaults, onPatch }) => (
  <AccordionItem value="links" className="border-b-0">
    <AccordionTrigger className="px-4 py-3 text-xs font-semibold tracking-wider text-foreground uppercase hover:no-underline">
      <span className="flex items-center gap-2">
        <Link2 className="size-3.5 text-tab-design" />
        Links
      </span>
    </AccordionTrigger>
    <AccordionContent className="px-4 pt-0 pb-4">
      <div className="flex flex-col">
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
    </AccordionContent>
  </AccordionItem>
);
