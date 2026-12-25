import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
import { TooltipProvider } from "@/components/ui/tooltip";
import { patchDesignPath, type DesignRecord } from "@/features/design/designPatch";
import { PageSection } from "@/features/design/components/sections/PageSection";
import { ColorsSection } from "@/features/design/components/sections/ColorsSection";
import { TypographySection } from "@/features/design/components/sections/TypographySection";
import { FontsSection } from "@/features/design/components/sections/FontsSection";
import { HeaderSection } from "@/features/design/components/sections/HeaderSection";
import { LinksSection } from "@/features/design/components/sections/LinksSection";
import { AdvancedSection } from "@/features/design/components/sections/AdvancedSection";

interface DesignEditorProps {
  model: RenderCVFormModel;
  onChange: (updated: RenderCVFormModel) => void;
}

export const DesignEditor: React.FC<DesignEditorProps> = ({ model, onChange }) => {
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
  const currentThemeIdx = Math.max(
    0,
    THEME_OPTIONS.findIndex((t) => t.value === currentTheme),
  );
  const currentThemeOption = THEME_OPTIONS[currentThemeIdx];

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
          <CardContent className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Theme
                </span>
                <Badge variant="secondary" className="text-[11px] font-medium">
                  {currentThemeIdx + 1} / {THEME_OPTIONS.length}
                </Badge>
              </div>
              <ButtonGroup aria-label="Theme selector">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  className="size-7"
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
                    className="min-w-[170px] text-xs font-semibold"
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
                  className="size-7"
                  onClick={handleNextTheme}
                  aria-label="Next theme"
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </ButtonGroup>
            </div>
            {currentThemeOption?.description && (
              <p className="text-xs text-muted-foreground">{currentThemeOption.description}</p>
            )}
          </CardContent>
        </Card>

        <Card size="sm" className="py-0">
          <Accordion
            multiple
            defaultValue={["page", "colors", "typography"]}
            className="divide-y divide-border"
          >
            <PageSection design={design} onPatch={patchDesign} />
            <ColorsSection design={design} onPatch={patchDesign} />
            <TypographySection design={design} onPatch={patchDesign} />
            <FontsSection design={design} onPatch={patchDesign} />
            <HeaderSection design={design} onPatch={patchDesign} />
            <LinksSection design={design} onPatch={patchDesign} />
            <AdvancedSection design={design} onPatch={patchDesign} />
          </Accordion>
        </Card>
      </div>
    </TooltipProvider>
  );
};
