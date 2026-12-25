import React from "react";
import { Link2, Plus, Trash2 } from "lucide-react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export interface CustomConnection {
  placeholder: string;
  url?: string;
  fontawesome_icon: string;
}

interface CustomConnectionsSectionProps {
  connections: CustomConnection[];
  onAdd: () => void;
  onUpdate: (index: number, patch: Partial<CustomConnection>) => void;
  onRequestDelete: (index: number, label: string) => void;
}

export const CustomConnectionsSection: React.FC<CustomConnectionsSectionProps> = ({
  connections,
  onAdd,
  onUpdate,
  onRequestDelete,
}) => (
  <Card size="sm" className="gap-0 py-0 ring-border">
    <AccordionItem value="connections" className="not-last:border-b-0">
      <div className="flex items-center gap-2 px-3 py-1.5 sm:px-4">
        <AccordionTrigger className="min-w-0 flex-1 items-center gap-2 py-1.5 text-sm font-semibold hover:no-underline">
          <Link2 className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">Custom Connections</span>
          <Badge variant="outline" className="text-[11px] font-normal tabular-nums">
            {connections.length}
          </Badge>
        </AccordionTrigger>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 shrink-0 gap-1 px-2 text-xs text-primary hover:text-primary"
          onClick={onAdd}
          aria-label="Add custom connection"
        >
          <Plus className="size-3.5" />
          Add
        </Button>
      </div>
      <AccordionContent className="px-4 pt-0 pb-4">
        <Separator className="mb-3" />
        {connections.length === 0 ? (
          <p className="text-xs text-muted-foreground">No custom connections added.</p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {connections.map((conn, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 sm:grid-cols-[7rem_8.5rem_1fr_auto] sm:items-center"
              >
                <Input
                  className="h-9"
                  aria-label={`Connection icon ${idx + 1}`}
                  value={conn.fontawesome_icon}
                  placeholder="Icon (e.g. link)"
                  onChange={(e) => onUpdate(idx, { fontawesome_icon: e.target.value })}
                />
                <Input
                  className="h-9"
                  aria-label={`Connection label ${idx + 1}`}
                  value={conn.placeholder}
                  placeholder="Label"
                  onChange={(e) => onUpdate(idx, { placeholder: e.target.value })}
                />
                <Input
                  className="h-9"
                  type="url"
                  aria-label={`Connection URL ${idx + 1}`}
                  value={conn.url || ""}
                  placeholder="https://..."
                  onChange={(e) => onUpdate(idx, { url: e.target.value })}
                />
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="size-9 justify-self-end text-destructive hover:bg-destructive/10 hover:text-destructive sm:size-7"
                        onClick={() =>
                          onRequestDelete(idx, conn.placeholder || "Custom connection")
                        }
                        aria-label={`Remove custom connection ${idx + 1}`}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    }
                  />
                  <TooltipContent>Remove connection</TooltipContent>
                </Tooltip>
              </div>
            ))}
          </div>
        )}
      </AccordionContent>
    </AccordionItem>
  </Card>
);
