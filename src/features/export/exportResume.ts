import { toast } from "sonner";
import type { ResumeRecord } from "@/features/resumes/storage/cvStorage";
import {
  ACCEPTED_PHOTO_TYPES,
  loadResumePhoto,
  sanitizePhotoFilename,
  type StoredPhoto,
} from "@/features/resumes/storage/photoStorage";
import {
  slugifyFilename,
  downloadBlob,
  downloadText,
  downloadUrl,
} from "@/features/export/download";
import { exportPdfAsPng } from "@/features/export/pdfExport";
import { createZipBlob, readZipEntries, type ZipEntry } from "@/features/export/zip";

export interface BackupManifestEntry {
  title: string;
  yamlFile: string;
  photoFile?: string;
  photoName?: string;
  photoMimeType?: string;
}

export interface BackupManifest {
  version: 1;
  resumes: BackupManifestEntry[];
}

export interface ParsedBackupResume {
  title: string;
  yaml: string;
  photo: StoredPhoto | null;
}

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

function deduplicateFilename(baseFilename: string, usedNames: Set<string>): string {
  let filename = baseFilename;
  if (usedNames.has(filename)) {
    const dotIdx = baseFilename.lastIndexOf(".");
    const stem = dotIdx > 0 ? baseFilename.slice(0, dotIdx) : baseFilename;
    const ext = dotIdx > 0 ? baseFilename.slice(dotIdx) : "";
    let suffix = 2;
    while (usedNames.has(`${stem}_${suffix}${ext}`)) {
      suffix += 1;
    }
    filename = `${stem}_${suffix}${ext}`;
  }
  usedNames.add(filename);
  return filename;
}

export async function exportAllResumesZip(
  resumes: ResumeRecord[],
  photoLoader: (resumeId: string) => Promise<StoredPhoto | null> = loadResumePhoto,
): Promise<void> {
  const encoder = new TextEncoder();
  const usedNames = new Set<string>();
  const entries: ZipEntry[] = [];
  const manifestResumes: BackupManifestEntry[] = [];
  let photoCount = 0;

  for (const resume of resumes) {
    const yamlFile = deduplicateFilename(
      slugifyFilename(resume.title, "yaml", "resume.yaml"),
      usedNames,
    );
    entries.push({ name: yamlFile, data: encoder.encode(resume.yaml) });

    const manifestEntry: BackupManifestEntry = {
      title: resume.title,
      yamlFile,
    };

    const photo = await photoLoader(resume.id).catch(() => null);
    if (photo && photo.bytes.byteLength > 0) {
      const safeName = sanitizePhotoFilename(photo.filename, photo.mimeType);
      const photoFile = deduplicateFilename(`photos/${safeName}`, usedNames);
      entries.push({ name: photoFile, data: photo.bytes });
      manifestEntry.photoFile = photoFile;
      manifestEntry.photoName = safeName;
      manifestEntry.photoMimeType = photo.mimeType;
      photoCount += 1;
    }

    manifestResumes.push(manifestEntry);
  }

  const manifest: BackupManifest = { version: 1, resumes: manifestResumes };
  entries.push({ name: "manifest.json", data: encoder.encode(JSON.stringify(manifest, null, 2)) });

  downloadBlob(createZipBlob(entries), "rendercv_resumes.zip");
  const photoSuffix =
    photoCount > 0 ? ` and ${photoCount} photo${photoCount === 1 ? "" : "s"}` : "";
  toast.success(
    `Exported ${resumes.length} resume${resumes.length === 1 ? "" : "s"}${photoSuffix} as ZIP`,
  );
}

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

function inferPhotoMime(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return MIME_BY_EXT[ext] ?? "image/png";
}

export async function parseBackupZip(bytes: Uint8Array): Promise<ParsedBackupResume[]> {
  const entries = await readZipEntries(bytes);
  const byName = new Map<string, Uint8Array>();
  for (const entry of entries) {
    byName.set(entry.name, entry.data);
  }

  const decoder = new TextDecoder();
  const manifestBytes = byName.get("manifest.json");
  if (manifestBytes) {
    const parsed = JSON.parse(decoder.decode(manifestBytes)) as Partial<BackupManifest>;
    if (parsed.version === 1 && Array.isArray(parsed.resumes)) {
      const results: ParsedBackupResume[] = [];
      for (const item of parsed.resumes) {
        if (!item || typeof item !== "object" || typeof item.yamlFile !== "string") continue;
        const yamlBytes = byName.get(item.yamlFile);
        if (!yamlBytes) continue;
        let photo: StoredPhoto | null = null;
        if (typeof item.photoFile === "string") {
          const photoBytes = byName.get(item.photoFile);
          if (photoBytes && photoBytes.byteLength > 0) {
            const rawFilename =
              typeof item.photoName === "string"
                ? item.photoName
                : (item.photoFile.split("/").pop() ?? "profile_photo.png");
            const mimeType =
              typeof item.photoMimeType === "string" &&
              ACCEPTED_PHOTO_TYPES.includes(
                item.photoMimeType as (typeof ACCEPTED_PHOTO_TYPES)[number],
              )
                ? item.photoMimeType
                : inferPhotoMime(rawFilename);
            const filename = sanitizePhotoFilename(rawFilename, mimeType);
            photo = { filename, mimeType, bytes: photoBytes };
          }
        }
        results.push({
          title:
            typeof item.title === "string" ? item.title : item.yamlFile.replace(/\.ya?ml$/i, ""),
          yaml: decoder.decode(yamlBytes),
          photo,
        });
      }
      return results;
    }
  }

  // Fallback: ZIP without manifest.json — import all .yaml/.yml entries
  const results: ParsedBackupResume[] = [];
  for (const entry of entries) {
    if (!/\.(ya?ml)$/i.test(entry.name) || entry.name.endsWith("/")) continue;
    const baseName = entry.name.split("/").pop() ?? entry.name;
    results.push({
      title: baseName.replace(/\.(ya?ml)$/i, "") || "Imported Resume",
      yaml: decoder.decode(entry.data),
      photo: null,
    });
  }
  return results;
}
