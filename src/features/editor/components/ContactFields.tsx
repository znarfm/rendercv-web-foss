import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { str } from "@/lib/utils";

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: React.HTMLInputTypeAttribute;
  error?: string | null;
  description?: React.ReactNode;
}

export const TextField: React.FC<TextFieldProps> = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  error,
  description,
}) => (
  <Field>
    <FieldLabel htmlFor={id}>{label}</FieldLabel>
    <Input
      id={id}
      type={type}
      className="h-9"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
    />
    {description && <FieldDescription className="text-xs">{description}</FieldDescription>}
    {error && (
      <FieldError id={`${id}-error`} className="text-xs">
        {error}
      </FieldError>
    )}
  </Field>
);

function toStringList(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value.map((item) => str(item)).filter((item) => item.length > 0);
  if (typeof value === "string" && value.length > 0) return [value];
  return [];
}

function packStringList(items: string[]): string | string[] | undefined {
  const nonEmpty = items.map((item) => item.trim()).filter((item) => item.length > 0);
  if (nonEmpty.length === 0) return undefined;
  return nonEmpty.length === 1 ? nonEmpty[0] : nonEmpty;
}

interface MultiValueFieldProps {
  idPrefix: string;
  label: string;
  singularLabel: string;
  value: string | string[] | undefined;
  onChange: (value: string | string[] | undefined) => void;
  placeholder?: string;
  type?: React.HTMLInputTypeAttribute;
}

export const MultiValueField: React.FC<MultiValueFieldProps> = ({
  idPrefix,
  label,
  singularLabel,
  value,
  onChange,
  placeholder,
  type = "text",
}) => {
  const externalList = toStringList(value);
  const externalKey = JSON.stringify(externalList);
  const [rows, setRows] = useState<string[]>(() => (externalList.length > 0 ? externalList : [""]));
  const [lastExternalKey, setLastExternalKey] = useState<string>(externalKey);

  if (externalKey !== lastExternalKey) {
    setLastExternalKey(externalKey);
    const localNormalizedKey = JSON.stringify(
      rows.map((item) => item.trim()).filter((item) => item.length > 0),
    );
    if (externalKey !== localNormalizedKey) {
      setRows(externalList.length > 0 ? externalList : [""]);
    }
  }

  const updateAt = (index: number, nextValue: string) => {
    const next = [...rows];
    next[index] = nextValue;
    setRows(next);
    onChange(packStringList(next));
  };

  const removeAt = (index: number) => {
    const next = rows.filter((_, i) => i !== index);
    setRows(next.length > 0 ? next : [""]);
    onChange(packStringList(next));
  };

  const canAdd = rows[rows.length - 1]?.trim().length > 0;

  return (
    <Field>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel htmlFor={`${idPrefix}-0`}>{label}</FieldLabel>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1 px-2 text-xs text-primary hover:text-primary"
          disabled={!canAdd}
          onClick={() => setRows([...rows, ""])}
          aria-label={`Add ${singularLabel}`}
        >
          <Plus className="size-3" />
          Add
        </Button>
      </div>
      <div className="flex flex-col gap-2">
        {rows.map((item, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <Input
              id={`${idPrefix}-${idx}`}
              type={type}
              className="h-9 flex-1"
              value={item}
              placeholder={placeholder}
              aria-label={idx === 0 ? label : `${label} ${idx + 1}`}
              onChange={(e) => updateAt(idx, e.target.value)}
            />
            {rows.length > 1 && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => removeAt(idx)}
                      aria-label={`Remove ${singularLabel} ${idx + 1}`}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  }
                />
                <TooltipContent>Remove {singularLabel}</TooltipContent>
              </Tooltip>
            )}
          </div>
        ))}
      </div>
    </Field>
  );
};
