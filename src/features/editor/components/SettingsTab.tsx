import React, { useState } from "react";
import { Bold, SlidersHorizontal, X } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Card } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { str } from "@/lib/utils";
import { TextField } from "./ContactFields";

interface SettingsTabProps {
  settings: Record<string, unknown>;
  onUpdate: (fields: Record<string, unknown>) => void;
  openSections?: string[];
  onOpenSectionsChange?: (next: string[]) => void;
}

function isValidCurrentDate(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === "today") return true;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  onUpdate,
  openSections,
  onOpenSectionsChange,
}) => {
  const [newKeyword, setNewKeyword] = useState("");
  const externalDate = str(settings.current_date, "today");
  const [lastExternalDate, setLastExternalDate] = useState<string>(externalDate);
  const [dateDraft, setDateDraft] = useState<string | null>(null);
  if (externalDate !== lastExternalDate) {
    setLastExternalDate(externalDate);
    setDateDraft(null);
  }
  const currentDate = dateDraft ?? externalDate;
  const dateError = isValidCurrentDate(currentDate)
    ? null
    : "Enter 'today' or a valid calendar date like 2026-12-25.";
  const boldKeywords = Array.isArray(settings.bold_keywords)
    ? settings.bold_keywords.filter((item): item is string => typeof item === "string")
    : [];

  const handleAddKeyword = () => {
    const kw = newKeyword.trim();
    if (!kw) return;
    if (!boldKeywords.includes(kw)) {
      onUpdate({ bold_keywords: [...boldKeywords, kw] });
    }
    setNewKeyword("");
  };

  return (
    <Accordion
      multiple
      {...(openSections !== undefined && onOpenSectionsChange
        ? { value: openSections, onValueChange: onOpenSectionsChange }
        : { defaultValue: ["general"] })}
      className="gap-0"
    >
      <Card size="sm" className="gap-0 py-0 ring-border">
        <AccordionItem value="general" className="border-b border-border">
          <AccordionTrigger className="px-4 py-3 text-sm font-semibold hover:no-underline">
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="size-4 text-tab-settings" />
              General Settings
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-4 pt-0 pb-4">
            <Separator className="mb-4" />
            <div className="grid grid-cols-1 gap-3 @sm:grid-cols-2">
              <TextField
                id="settings-current-date"
                label="Current Date"
                value={currentDate}
                onChange={(v) => {
                  if (isValidCurrentDate(v)) {
                    setDateDraft(null);
                    onUpdate({ current_date: v });
                  } else {
                    setDateDraft(v);
                  }
                }}
                placeholder="today or YYYY-MM-DD"
                error={dateError}
              />
              <TextField
                id="settings-pdf-title"
                label="PDF Title"
                value={str(settings.pdf_title, "NAME - CV")}
                onChange={(v) => onUpdate({ pdf_title: v })}
                placeholder="NAME - CV"
              />
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="keywords" className="border-b-0">
          <AccordionTrigger className="px-4 py-3 text-sm font-semibold hover:no-underline">
            <span className="flex items-center gap-2">
              <Bold className="size-4 text-tab-settings" />
              Bold Keywords
              {boldKeywords.length > 0 && (
                <Badge
                  variant="outline"
                  className="h-5 border-tab-settings-border bg-tab-settings-subtle px-1.5 text-[11px] font-medium text-tab-settings tabular-nums"
                >
                  {boldKeywords.length}
                </Badge>
              )}
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-4 pt-0 pb-4">
            <Separator className="mb-4" />
            <Field>
              <FieldLabel htmlFor="settings-new-keyword">Add Keyword</FieldLabel>
              <ButtonGroup className="w-full">
                <Input
                  id="settings-new-keyword"
                  className="h-9 flex-1"
                  placeholder="Add a keyword to bold in PDF"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newKeyword.trim()) {
                      e.preventDefault();
                      handleAddKeyword();
                    }
                  }}
                />
                <Button
                  type="button"
                  className="h-9 shrink-0 px-3 text-xs font-semibold"
                  onClick={handleAddKeyword}
                  disabled={!newKeyword.trim()}
                >
                  Add
                </Button>
              </ButtonGroup>
            </Field>

            {boldKeywords.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {boldKeywords.map((kw, i) => (
                  <Badge
                    key={`${kw}-${i}`}
                    variant="outline"
                    className="h-7 gap-1 border-tab-settings-border bg-tab-settings-subtle pr-0.5 pl-2.5 text-xs font-medium text-tab-settings max-lg:h-9 max-lg:pr-0"
                  >
                    <span>{kw}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      className="size-6 rounded-full text-tab-settings hover:bg-background/80 hover:text-foreground max-lg:size-9"
                      aria-label={`Remove keyword ${kw}`}
                      onClick={() =>
                        onUpdate({
                          bold_keywords: boldKeywords.filter((_, idx) => idx !== i),
                        })
                      }
                    >
                      <X className="size-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            )}
          </AccordionContent>
        </AccordionItem>
      </Card>
    </Accordion>
  );
};
