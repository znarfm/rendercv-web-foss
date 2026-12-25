import React from "react";
import { Plus, Share2, Trash2 } from "lucide-react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SOCIAL_PLATFORM_OPTIONS } from "@/config/options";
import type { RenderCVSocial } from "@/features/editor/utils/yamlAdapter";

interface SocialNetworksSectionProps {
  socialNetworks: RenderCVSocial[];
  onAdd: () => void;
  onUpdate: (index: number, updated: Partial<RenderCVSocial>) => void;
  onRequestDelete: (index: number, label: string) => void;
}

export const SocialNetworksSection: React.FC<SocialNetworksSectionProps> = ({
  socialNetworks,
  onAdd,
  onUpdate,
  onRequestDelete,
}) => (
  <Card size="sm" className="gap-0 py-0 ring-border">
    <AccordionItem value="social" className="not-last:border-b-0">
      <div className="flex items-center gap-2 px-3 py-1.5 sm:px-4">
        <AccordionTrigger className="min-w-0 flex-1 items-center gap-2 py-1.5 text-sm font-semibold hover:no-underline">
          <Share2 className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">Social Networks</span>
          <Badge variant="outline" className="text-[11px] font-normal tabular-nums">
            {socialNetworks.length}
          </Badge>
        </AccordionTrigger>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 shrink-0 gap-1 px-2 text-xs text-primary hover:text-primary"
          onClick={onAdd}
          aria-label="Add social network"
        >
          <Plus className="size-3.5" />
          Add
        </Button>
      </div>
      <AccordionContent className="px-4 pt-0 pb-4">
        <Separator className="mb-3" />
        {socialNetworks.length === 0 ? (
          <p className="text-xs text-muted-foreground">No social networks added.</p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {socialNetworks.map((sn, idx) => (
              <div key={idx} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Select
                  value={sn.network}
                  items={SOCIAL_PLATFORM_OPTIONS}
                  onValueChange={(value) => {
                    if (value) onUpdate(idx, { network: value });
                  }}
                >
                  <SelectTrigger
                    className="h-9 w-full shrink-0 sm:w-40"
                    aria-label={`Social network platform ${idx + 1}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex flex-1 items-center gap-2">
                  <Input
                    className="h-9 flex-1"
                    aria-label={`Social network username ${idx + 1}`}
                    value={sn.username}
                    placeholder="Username / Handle"
                    onChange={(e) => onUpdate(idx, { username: e.target.value })}
                  />
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="size-9 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive sm:size-7"
                          onClick={() =>
                            onRequestDelete(
                              idx,
                              sn.username ? `${sn.network} (${sn.username})` : sn.network,
                            )
                          }
                          aria-label={`Remove social network ${idx + 1}`}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      }
                    />
                    <TooltipContent>Remove social network</TooltipContent>
                  </Tooltip>
                </div>
              </div>
            ))}
          </div>
        )}
      </AccordionContent>
    </AccordionItem>
  </Card>
);
