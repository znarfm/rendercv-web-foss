import React from "react";
import { BookOpen, Calendar, Globe, Quote } from "lucide-react";
import { LANGUAGE_OPTIONS, MONTH_NAMES } from "@/config/options";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { str } from "@/lib/utils";
import { TextField } from "./ContactFields";

const DEFAULT_MONTH_ABBRS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "June",
  "July",
  "Aug",
  "Sept",
  "Oct",
  "Nov",
  "Dec",
];

interface LocaleTabProps {
  locale: Record<string, unknown>;
  onUpdate: (fields: Record<string, unknown>) => void;
  openSections?: string[];
  onOpenSectionsChange?: (next: string[]) => void;
}

export const LocaleTab: React.FC<LocaleTabProps> = ({
  locale,
  onUpdate,
  openSections,
  onOpenSectionsChange,
}) => {
  const phrasesRecord = (locale.phrases ?? {}) as Record<string, unknown>;
  const monthAbbrs = Array.isArray(locale.month_abbreviations)
    ? (locale.month_abbreviations as string[])
    : DEFAULT_MONTH_ABBRS;

  return (
    <Accordion
      multiple
      {...(openSections !== undefined && onOpenSectionsChange
        ? { value: openSections, onValueChange: onOpenSectionsChange }
        : { defaultValue: ["language", "terms", "phrases", "months"] })}
      className="gap-3"
    >
      <Card size="sm" className="gap-0 py-0 ring-border">
        <AccordionItem value="language" className="not-last:border-b-0">
          <AccordionTrigger className="px-4 py-3 text-sm font-semibold hover:no-underline">
            <span className="flex items-center gap-2">
              <Globe className="size-4 text-muted-foreground" />
              Language
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-4 pt-0 pb-4">
            <Separator className="mb-4" />
            <Field>
              <FieldLabel htmlFor="locale-language">Document Language</FieldLabel>
              <Select
                value={str(locale.language, "english") || "english"}
                items={LANGUAGE_OPTIONS}
                onValueChange={(value) => {
                  if (value) onUpdate({ language: value });
                }}
              >
                <SelectTrigger id="locale-language" className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <SelectItem key={lang.value} value={lang.value}>
                      {lang.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </AccordionContent>
        </AccordionItem>
      </Card>

      <Card size="sm" className="gap-0 py-0 ring-border">
        <AccordionItem value="terms" className="not-last:border-b-0">
          <AccordionTrigger className="px-4 py-3 text-sm font-semibold hover:no-underline">
            <span className="flex items-center gap-2">
              <BookOpen className="size-4 text-muted-foreground" />
              Terms
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-4 pt-0 pb-4">
            <Separator className="mb-4" />
            <div className="flex flex-col gap-3">
              <TextField
                id="locale-last-updated"
                label="Last Updated"
                value={str(locale.last_updated, "Last updated in")}
                onChange={(v) => onUpdate({ last_updated: v })}
              />
              <TextField
                id="locale-present"
                label="Present"
                value={str(locale.present, "present")}
                onChange={(v) => onUpdate({ present: v })}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TextField
                  id="locale-month"
                  label="Month (singular)"
                  value={str(locale.month, "month")}
                  onChange={(v) => onUpdate({ month: v })}
                />
                <TextField
                  id="locale-months"
                  label="Months (plural)"
                  value={str(locale.months, "months")}
                  onChange={(v) => onUpdate({ months: v })}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TextField
                  id="locale-year"
                  label="Year (singular)"
                  value={str(locale.year, "year")}
                  onChange={(v) => onUpdate({ year: v })}
                />
                <TextField
                  id="locale-years"
                  label="Years (plural)"
                  value={str(locale.years, "years")}
                  onChange={(v) => onUpdate({ years: v })}
                />
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Card>

      <Card size="sm" className="gap-0 py-0 ring-border">
        <AccordionItem value="phrases" className="not-last:border-b-0">
          <AccordionTrigger className="px-4 py-3 text-sm font-semibold hover:no-underline">
            <span className="flex items-center gap-2">
              <Quote className="size-4 text-muted-foreground" />
              Phrases
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-4 pt-0 pb-4">
            <Separator className="mb-4" />
            <Field>
              <FieldLabel htmlFor="locale-degree-area">Degree with Area</FieldLabel>
              <Input
                id="locale-degree-area"
                className="h-9"
                value={str(phrasesRecord.degree_with_area, "DEGREE in AREA")}
                onChange={(e) =>
                  onUpdate({
                    phrases: {
                      ...phrasesRecord,
                      degree_with_area: e.target.value,
                    },
                  })
                }
              />
              <FieldDescription className="text-xs">
                Use DEGREE and AREA as placeholders.
              </FieldDescription>
            </Field>
          </AccordionContent>
        </AccordionItem>
      </Card>

      <Card size="sm" className="gap-0 py-0 ring-border">
        <AccordionItem value="months" className="not-last:border-b-0">
          <AccordionTrigger className="px-4 py-3 text-sm font-semibold hover:no-underline">
            <span className="flex items-center gap-2">
              <Calendar className="size-4 text-muted-foreground" />
              Month Abbreviations
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-4 pt-0 pb-4">
            <Separator className="mb-4" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {MONTH_NAMES.map((month, idx) => (
                <TextField
                  key={month}
                  id={`locale-month-abbr-${idx}`}
                  label={month}
                  value={monthAbbrs[idx] || ""}
                  onChange={(val) => {
                    const copy = [...monthAbbrs];
                    copy[idx] = val;
                    onUpdate({ month_abbreviations: copy });
                  }}
                />
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Card>
    </Accordion>
  );
};
