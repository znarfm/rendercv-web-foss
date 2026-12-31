import React from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import type { RenderCVFormModel } from "@/features/editor/utils/yamlAdapter";
import { THEME_OPTIONS } from "@/config/options";
import { loadPreviewFonts } from "@/config/fonts";
import { Accordion } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { patchDesignPath, type DesignRecord } from "@/features/design/designPatch";
import { getThemeDefaults, hasDesignOverrides } from "@/features/design/themeDefaults";
import { PageSection } from "@/features/design/components/sections/PageSection";
import { ColorsSection } from "@/features/design/components/sections/ColorsSection";
import { TypographySection } from "@/features/design/components/sections/TypographySection";
import { FontsSection } from "@/features/design/components/sections/FontsSection";
import { HeaderSection } from "@/features/design/components/sections/HeaderSection";
import { AdvancedSection } from "@/features/design/components/sections/AdvancedSection";

interface DesignEditorProps {
  model: RenderCVFormModel;
  onChange: (updated: RenderCVFormModel) => void;
  openSections?: string[];
  onOpenSectionsChange?: (next: string[]) => void;
  hasPhoto?: boolean;
}

export const DesignEditor: React.FC<DesignEditorProps> = ({
  model,
  onChange,
  openSections,
  onOpenSectionsChange,
  hasPhoto = false,
}) => {
  React.useEffect(() => {
    loadPreviewFonts();
  }, []);

  const design = (model.design || {}) as DesignRecord;

  const patchDesign = (path: readonly string[], patch: DesignRecord) => {
    onChange({
      ...model,
      design: patchDesignPath(design, path, patch) as RenderCVFormModel["design"],
    });
  };

  const currentTheme = String(design.theme || "classic");
  const themeDefaults = getThemeDefaults(currentTheme);
  const hasOverrides = hasDesignOverrides(design);
  const foundThemeIdx = THEME_OPTIONS.findIndex((t) => t.value === currentTheme);
  const currentThemeIdx = foundThemeIdx >= 0 ? foundThemeIdx : 0;
  const currentThemeOption = foundThemeIdx >= 0 ? THEME_OPTIONS[foundThemeIdx] : undefined;

  const handleResetDesign = () => {
    onChange({
      ...model,
      design: { theme: currentTheme },
    });
    toast.success(`Reset design to "${currentThemeOption?.label || currentTheme}" defaults`);
  };

  const handlePrevTheme = () => {
    const prevIdx = (currentThemeIdx - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length;
    patchDesign([], { theme: THEME_OPTIONS[prevIdx].value });
  };

  const handleNextTheme = () => {
    const nextIdx = (currentThemeIdx + 1) % THEME_OPTIONS.length;
    patchDesign([], { theme: THEME_OPTIONS[nextIdx].value });
  };

  return (
    <TooltipProvider delay={300}>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 pb-6">
        <Card size="sm">
          <CardContent className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Theme
                </span>
                <Badge
                  variant="outline"
                  className="border-tab-design-border bg-tab-design-subtle text-[11px] font-medium text-tab-design tabular-nums"
                >
                  {currentThemeIdx + 1} / {THEME_OPTIONS.length}
                </Badge>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Reset to theme defaults"
                        disabled={!hasOverrides}
                        onClick={handleResetDesign}
                        className="size-9 text-muted-foreground hover:bg-tab-design-subtle hover:text-tab-design lg:size-6"
                      />
                    }
                  >
                    <RotateCcw className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent>Reset to theme defaults</TooltipContent>
                </Tooltip>
              </div>
              <ButtonGroup aria-label="Theme selector" className="w-full @sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  className="bg-secondary/40"
                  onClick={handlePrevTheme}
                  aria-label="Previous theme"
                >
                  <ChevronLeft className="size-3.5" />
                </Button>
                <Select
                  value={currentTheme}
                  onValueChange={(next) => {
                    if (next) patchDesign([], { theme: next });
                  }}
                >
                  <SelectTrigger
                    size="sm"
                    aria-label="Select theme"
                    className="min-w-0 flex-1 bg-secondary/40 text-xs font-semibold @sm:min-w-[170px] @sm:flex-none"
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
                  className="bg-secondary/40"
                  onClick={handleNextTheme}
                  aria-label="Next theme"
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </ButtonGroup>
            </div>
            {currentThemeOption?.description && (
              <p className="text-xs leading-relaxed text-muted-foreground">
                {currentThemeOption.description}
              </p>
            )}
          </CardContent>
        </Card>

        <Card size="sm" className="py-0">
          <Accordion
            multiple
            {...(openSections !== undefined && onOpenSectionsChange
              ? { value: openSections, onValueChange: onOpenSectionsChange }
              : { defaultValue: ["page"] })}
            className="divide-y divide-border"
          >
            <PageSection design={design} defaults={themeDefaults} onPatch={patchDesign} />
            <ColorsSection design={design} defaults={themeDefaults} onPatch={patchDesign} />
            <TypographySection design={design} defaults={themeDefaults} onPatch={patchDesign} />
            <FontsSection design={design} defaults={themeDefaults} onPatch={patchDesign} />
            <HeaderSection
              design={design}
              defaults={themeDefaults}
              onPatch={patchDesign}
              hasPhoto={hasPhoto}
            />
            <AdvancedSection design={design} defaults={themeDefaults} onPatch={patchDesign} />
          </Accordion>
        </Card>
      </div>
    </TooltipProvider>
  );
};
