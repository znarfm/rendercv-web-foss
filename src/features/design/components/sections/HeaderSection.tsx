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

export const HeaderSection: React.FC<DesignSectionProps & { hasPhoto?: boolean }> = ({
  design,
  defaults,
  onPatch,
  hasPhoto = false,
}) => (
  <AccordionItem value="header" className="border-b-0">
    <AccordionTrigger className="px-4 py-3 text-xs font-semibold tracking-wider text-foreground uppercase hover:no-underline">
      <span className="flex items-center gap-2">
        <LayoutTemplate className="size-3.5 text-tab-design" />
        Header &amp; Connections
      </span>
    </AccordionTrigger>
    <AccordionContent className="px-4 pt-0 pb-4">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col">
          <SettingRow label="Alignment">
            <ToggleGroup
              variant="outline"
              size="sm"
              spacing={0}
              aria-label="Header alignment"
              value={[design.header?.alignment || defaults.header.alignment]}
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

          {hasPhoto ? (
            <>
              <SettingRow label="Photo Position">
                <ToggleGroup
                  variant="outline"
                  size="sm"
                  spacing={0}
                  aria-label="Photo position"
                  value={[design.header?.photo_position || defaults.header.photo_position]}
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

              <div className="mt-2 grid grid-cols-1 gap-2 @md:grid-cols-2">
                <StackedDimension
                  label="Photo Width"
                  value={design.header?.photo_width || defaults.header.photo_width}
                  onChange={(v) => onPatch(["header"], { photo_width: v })}
                />
                <StackedDimension
                  label="Photo Space Left"
                  value={design.header?.photo_space_left || defaults.header.photo_space_left}
                  onChange={(v) => onPatch(["header"], { photo_space_left: v })}
                />
                <StackedDimension
                  label="Photo Space Right"
                  value={design.header?.photo_space_right || defaults.header.photo_space_right}
                  onChange={(v) => onPatch(["header"], { photo_space_right: v })}
                />
                <StackedDimension
                  label="Below Name"
                  value={design.header?.space_below_name || defaults.header.space_below_name}
                  onChange={(v) => onPatch(["header"], { space_below_name: v })}
                />
                <StackedDimension
                  label="Below Headline"
                  value={
                    design.header?.space_below_headline || defaults.header.space_below_headline
                  }
                  onChange={(v) => onPatch(["header"], { space_below_headline: v })}
                />
                <StackedDimension
                  label="Below Connections"
                  value={
                    design.header?.space_below_connections ||
                    defaults.header.space_below_connections
                  }
                  onChange={(v) => onPatch(["header"], { space_below_connections: v })}
                />
              </div>
            </>
          ) : (
            <p className="my-2 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              Photo layout controls appear after you add a photo in CV → Personal Information.
            </p>
          )}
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
              value={[
                design.header?.connections?.phone_number_format ||
                  defaults.header.connections.phone_number_format,
              ]}
              onValueChange={(next) => {
                if (next[0]) onPatch(["header", "connections"], { phone_number_format: next[0] });
              }}
            >
              <ToggleGroupItem value="national" className="px-2.5 text-xs" title="National format">
                National
              </ToggleGroupItem>
              <ToggleGroupItem
                value="international"
                className="px-2.5 text-xs"
                title="International format with country code"
              >
                International
              </ToggleGroupItem>
              <ToggleGroupItem
                value="e164"
                className="px-2.5 text-xs"
                title="E.164: country code without spaces, e.g. +12025550123"
              >
                E.164
              </ToggleGroupItem>
            </ToggleGroup>
          </SettingRow>
          <SettingRow label="Hyperlink" htmlFor="design-conn-hyperlink">
            <Switch
              id="design-conn-hyperlink"
              checked={Boolean(
                design.header?.connections?.hyperlink ?? defaults.header.connections.hyperlink,
              )}
              onCheckedChange={(v) => onPatch(["header", "connections"], { hyperlink: v })}
              className="cursor-pointer"
            />
          </SettingRow>
          <SettingRow label="Show Icons" htmlFor="design-conn-icons">
            <Switch
              id="design-conn-icons"
              checked={Boolean(
                design.header?.connections?.show_icons ?? defaults.header.connections.show_icons,
              )}
              onCheckedChange={(v) => onPatch(["header", "connections"], { show_icons: v })}
              className="cursor-pointer"
            />
          </SettingRow>
          <SettingRow label="Display URLs Instead of Usernames" htmlFor="design-conn-urls">
            <Switch
              id="design-conn-urls"
              checked={Boolean(
                design.header?.connections?.display_urls_instead_of_usernames ??
                defaults.header.connections.display_urls_instead_of_usernames,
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
              value={design.header?.connections?.separator ?? defaults.header.connections.separator}
              onChange={(e) => onPatch(["header", "connections"], { separator: e.target.value })}
              className="h-7 w-14 text-center font-mono text-xs"
            />
          </SettingRow>
          <SettingRow label="Space Between Connections">
            <DimensionInput
              label="Space Between Connections"
              value={
                design.header?.connections?.space_between_connections ||
                defaults.header.connections.space_between_connections
              }
              onChange={(v) => onPatch(["header", "connections"], { space_between_connections: v })}
            />
          </SettingRow>
        </div>
      </div>
    </AccordionContent>
  </AccordionItem>
);
