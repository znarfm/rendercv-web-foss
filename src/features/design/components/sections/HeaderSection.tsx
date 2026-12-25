import React from "react";
import { AlignCenter, AlignLeft, AlignRight, LayoutTemplate } from "lucide-react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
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
import type { DesignSectionProps } from "@/features/design/designPatch";

export const HeaderSection: React.FC<DesignSectionProps> = ({ design, onPatch }) => (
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
                if (next[0]) onPatch(["header"], { alignment: next[0] });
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
                if (next[0]) onPatch(["header"], { photo_position: next[0] });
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
              onChange={(v) => onPatch(["header"], { photo_width: v })}
            />
            <StackedDimension
              label="Photo Space Left"
              value={design.header?.photo_space_left || "0.4cm"}
              onChange={(v) => onPatch(["header"], { photo_space_left: v })}
            />
            <StackedDimension
              label="Photo Space Right"
              value={design.header?.photo_space_right || "0.4cm"}
              onChange={(v) => onPatch(["header"], { photo_space_right: v })}
            />
            <StackedDimension
              label="Below Name"
              value={design.header?.space_below_name || "0.25cm"}
              onChange={(v) => onPatch(["header"], { space_below_name: v })}
            />
            <StackedDimension
              label="Below Headline"
              value={design.header?.space_below_headline || "0.3cm"}
              onChange={(v) => onPatch(["header"], { space_below_headline: v })}
            />
            <StackedDimension
              label="Below Connections"
              value={design.header?.space_below_connections || "0.5cm"}
              onChange={(v) => onPatch(["header"], { space_below_connections: v })}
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
                if (next[0]) onPatch(["header", "connections"], { phone_number_format: next[0] });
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
              onCheckedChange={(v) => onPatch(["header", "connections"], { hyperlink: v })}
              className="cursor-pointer"
            />
          </SettingRow>
          <SettingRow label="Show Icons" htmlFor="design-conn-icons">
            <Switch
              id="design-conn-icons"
              checked={Boolean(design.header?.connections?.show_icons ?? true)}
              onCheckedChange={(v) => onPatch(["header", "connections"], { show_icons: v })}
              className="cursor-pointer"
            />
          </SettingRow>
          <SettingRow label="Display URLs Instead of Usernames" htmlFor="design-conn-urls">
            <Switch
              id="design-conn-urls"
              checked={Boolean(
                design.header?.connections?.display_urls_instead_of_usernames ?? false,
              )}
              onCheckedChange={(v) =>
                onPatch(["header", "connections"], { display_urls_instead_of_usernames: v })
              }
              className="cursor-pointer"
            />
          </SettingRow>
          <SettingRow label="Separator" htmlFor="design-conn-separator">
            <Input
              id="design-conn-separator"
              value={design.header?.connections?.separator ?? "|"}
              onChange={(e) => onPatch(["header", "connections"], { separator: e.target.value })}
              className="h-7 w-14 text-center font-mono text-xs"
            />
          </SettingRow>
          <SettingRow label="Space Between Connections">
            <DimensionInput
              label="Space Between Connections"
              value={design.header?.connections?.space_between_connections || "0.5cm"}
              onChange={(v) => onPatch(["header", "connections"], { space_between_connections: v })}
            />
          </SettingRow>
        </div>
      </div>
    </AccordionContent>
  </AccordionItem>
);
