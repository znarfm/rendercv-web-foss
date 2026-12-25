import { formatForDisplay } from "@tanstack/react-hotkeys";
import {
  ChevronDown,
  Code2,
  Download,
  FileCode,
  FileCode2,
  FileText,
  FileType,
  Image,
  MoreVertical,
} from "lucide-react";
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

interface ExportDropdownProps extends ExportMenuProps {
  includePdf: boolean;
  ariaLabel: string;
  triggerClassName: string;
  icon: React.ReactNode;
}

function ExportDropdown({
  includePdf,
  ariaLabel,
  triggerClassName,
  icon,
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
}: ExportDropdownProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={ariaLabel}
            className={triggerClassName}
          />
        }
      >
        {icon}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-44">
        {includePdf && (
          <DropdownMenuItem onClick={onExportPdf} disabled={!canExportPdf}>
            <FileText className="size-3.5" />
            Download PDF
          </DropdownMenuItem>
        )}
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
  );
}

export function ExportMenu(props: ExportMenuProps) {
  return (
    <ButtonGroup aria-label="Export">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Download PDF"
              onClick={props.onExportPdf}
              disabled={!props.canExportPdf}
              className="size-9 bg-secondary/60 sm:h-7 sm:w-auto sm:gap-1 sm:px-2.5 sm:text-xs sm:font-semibold"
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

      <ExportDropdown
        {...props}
        includePdf
        ariaLabel="More export options"
        triggerClassName="hidden size-7 bg-secondary/60 sm:inline-flex"
        icon={<ChevronDown className="size-3.5" />}
      />

      <ExportDropdown
        {...props}
        includePdf={false}
        ariaLabel="More exports"
        triggerClassName="size-9 bg-secondary/60 sm:hidden"
        icon={<MoreVertical className="size-4" />}
      />
    </ButtonGroup>
  );
}
