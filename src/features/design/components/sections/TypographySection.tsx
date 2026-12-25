import React from "react";
import { AlignCenter, AlignJustify, AlignLeft, AlignRight, Type } from "lucide-react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DimensionInput } from "@/features/design/components/DimensionInput";
import { SettingRow } from "@/features/design/components/DesignPrimitives";
import type { DesignSectionProps } from "@/features/design/designPatch";

export const TypographySection: React.FC<DesignSectionProps> = ({ design, defaults, onPatch }) => {
  const typo = design.typography || {};

  return (
    <AccordionItem value="typography" className="border-b-0">
      <AccordionTrigger className="px-4 py-3 text-xs font-semibold tracking-wider text-foreground uppercase hover:no-underline">
        <span className="flex items-center gap-2">
          <Type className="size-3.5 text-tab-design" />
          Typography
        </span>
      </AccordionTrigger>
      <AccordionContent className="px-4 pt-0 pb-4">
        <div className="flex flex-col">
          <SettingRow label="Line Spacing">
            <DimensionInput
              label="Line Spacing"
              value={typo.line_spacing || defaults.typography.line_spacing}
              onChange={(v) => onPatch(["typography"], { line_spacing: v })}
            />
          </SettingRow>
          <SettingRow label="Alignment">
            <ToggleGroup
              variant="outline"
              size="sm"
              spacing={0}
              aria-label="Typography alignment"
              value={[typo.alignment || defaults.typography.alignment]}
              onValueChange={(next) => {
                if (next[0]) onPatch(["typography"], { alignment: next[0] });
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
                      <ToggleGroupItem
                        value={align.id}
                        className="px-2 text-xs"
                        aria-label={align.tip}
                      >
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
              value={[
                typo.date_and_location_column_alignment ||
                  defaults.typography.date_and_location_column_alignment,
              ]}
              onValueChange={(next) => {
                if (next[0]) {
                  onPatch(["typography"], { date_and_location_column_alignment: next[0] });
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
  );
};
