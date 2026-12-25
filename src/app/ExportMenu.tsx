import { formatForDisplay } from "@tanstack/react-hotkeys";
import { ChevronDown, Code2, Download, FileCode, FileCode2, FileType, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export interface ExportMenuProps {
  canExportPdf: boolean;
  canExportYaml: boolean;
  canExportTypst: boolean;
  canExportHtml: boolean;
  canExportMarkdown: boolean;
  exportingPng: boolean;
  onExportPdf: () => void;
  onExportYaml: () => void;
  onExportTypst: () => void;
  onExportHtml: () => void;
  onExportMarkdown: () => void;
  onExportPng: () => void;
}

export function ExportMenu({
  canExportPdf,
  canExportYaml,
  canExportTypst,
  canExportHtml,
  canExportMarkdown,
  exportingPng,
  onExportPdf,
  onExportYaml,
  onExportTypst,
  onExportHtml,
  onExportMarkdown,
  onExportPng,
}: ExportMenuProps) {
  return (
    <ButtonGroup aria-label="Export">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="default"
              size="icon-sm"
              aria-label="Download PDF"
              onClick={onExportPdf}
              disabled={!canExportPdf}
              className="size-9 sm:h-7 sm:w-auto sm:gap-1.5 sm:px-2.5 sm:text-xs sm:font-semibold"
            />
          }
        >
          <Download className="size-4 sm:size-3.5" />
          <span className="hidden sm:inline">PDF</span>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="gap-2">
          <span>Download PDF</span>
          <Kbd>{formatForDisplay("Mod+S")}</Kbd>
        </TooltipContent>
      </Tooltip>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="default"
              size="icon-sm"
              aria-label="More export options"
              className="size-9 border-l border-primary-foreground/20 sm:size-7"
            />
          }
        >
          <ChevronDown className="size-4 sm:size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto min-w-44">
          <DropdownMenuItem onClick={onExportYaml} disabled={!canExportYaml}>
            <FileCode className="size-3.5" />
            Download YAML
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onExportTypst} disabled={!canExportTypst}>
            <FileType className="size-3.5" />
            Download Typst (.typ)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onExportHtml} disabled={!canExportHtml}>
            <Code2 className="size-3.5" />
            Download HTML (.html)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onExportMarkdown} disabled={!canExportMarkdown}>
            <FileCode2 className="size-3.5" />
            Download Markdown (.md)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onExportPng} disabled={!canExportPdf || exportingPng}>
            <Image className="size-3.5" />
            {exportingPng ? "Exporting PNG..." : "Download PNG"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  );
}
