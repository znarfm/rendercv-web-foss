import { toast } from "sonner";
import type { ResumeRecord } from "@/features/resumes/storage/cvStorage";
import {
  slugifyFilename,
  downloadBlob,
  downloadText,
  downloadUrl,
} from "@/features/export/download";
import { exportPdfAsPng } from "@/features/export/pdfExport";
import { createZipBlob } from "@/features/export/zip";

export function exportPdf(pdfUrl: string | null, title?: string): void {
  if (!pdfUrl) return;
  const filename = slugifyFilename(title, "pdf", "resume.pdf");
  downloadUrl(pdfUrl, filename);
  toast.success(`Exported ${filename}`);
}

export function exportYaml(resume: ResumeRecord | undefined): void {
  if (!resume) return;
  const filename = slugifyFilename(resume.title, "yaml", "resume.yaml");
  downloadText(resume.yaml, filename, "application/x-yaml;charset=utf-8");
  toast.success(`Exported ${filename}`);
}

export function exportTypst(typstSource: string | null, title?: string): void {
  if (!typstSource) return;
  const filename = slugifyFilename(title, "typ", "resume.typ");
  downloadText(typstSource, filename, "text/plain;charset=utf-8");
  toast.success(`Exported ${filename}`);
}

export function exportHtml(htmlSource: string | null, title?: string): void {
  if (!htmlSource) return;
  const filename = slugifyFilename(title, "html", "resume.html");
  downloadText(htmlSource, filename, "text/html;charset=utf-8");
  toast.success(`Exported ${filename}`);
}

export function exportMarkdown(markdownSource: string | null, title?: string): void {
  if (!markdownSource) return;
  const filename = slugifyFilename(title, "md", "resume.md");
  downloadText(markdownSource, filename, "text/markdown;charset=utf-8");
  toast.success(`Exported ${filename}`);
}

export async function exportPng(pdfUrl: string, title?: string): Promise<void> {
  try {
    await exportPdfAsPng(pdfUrl, title);
    toast.success("Exported PNG images");
  } catch (err) {
    toast.error("PNG export failed", {
      description: err instanceof Error ? err.message : String(err),
    });
  }
}

export function exportAllResumesZip(resumes: ResumeRecord[]): void {
  const encoder = new TextEncoder();
  const usedNames = new Set<string>();
  const entries = resumes.map((resume) => {
    const baseFilename = slugifyFilename(resume.title, "yaml", "resume.yaml");
    let filename = baseFilename;
    if (usedNames.has(filename)) {
      const stem = baseFilename.replace(/\.yaml$/, "");
      let suffix = 2;
      while (usedNames.has(`${stem}_${suffix}.yaml`)) {
        suffix += 1;
      }
      filename = `${stem}_${suffix}.yaml`;
    }
    usedNames.add(filename);
    return { name: filename, data: encoder.encode(resume.yaml) };
  });
  downloadBlob(createZipBlob(entries), "rendercv_resumes.zip");
  toast.success(`Exported ${entries.length} resume${entries.length === 1 ? "" : "s"} as ZIP`);
}
