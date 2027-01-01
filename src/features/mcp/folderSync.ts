import { slugifyFilename } from "@/features/export/download";
import { createResumeRecord, type ResumeRecord } from "@/features/resumes/storage/cvStorage";

export interface FolderYamlFile {
  filename: string;
  content: string;
  lastModified: number;
}

export interface DirectoryEntryLike {
  kind: "file" | "directory";
  name: string;
}

export interface FileHandleLike extends DirectoryEntryLike {
  kind: "file";
  getFile: () => Promise<{ text: () => Promise<string>; lastModified: number }>;
  createWritable: () => Promise<{
    write: (data: string) => Promise<void>;
    close: () => Promise<void>;
  }>;
}

export interface DirectoryHandleLike {
  name: string;
  values: () => AsyncIterable<DirectoryEntryLike>;
  getFileHandle: (name: string, options?: { create?: boolean }) => Promise<FileHandleLike>;
}

export function isFolderSyncSupported(): boolean {
  if (typeof window === "undefined") return false;
  const candidate = window as Window & { showDirectoryPicker?: unknown };
  return typeof candidate.showDirectoryPicker === "function";
}

export async function pickSyncDirectory(): Promise<DirectoryHandleLike> {
  const picker = (
    window as Window & {
      showDirectoryPicker?: (options?: {
        mode?: "read" | "readwrite";
      }) => Promise<DirectoryHandleLike>;
    }
  ).showDirectoryPicker;
  if (typeof picker !== "function") {
    throw new Error("File System Access API is not supported in this browser.");
  }
  return picker({ mode: "readwrite" });
}

export function buildResumeFilenameMap(resumes: ResumeRecord[]): Map<string, string> {
  const used = new Set<string>();
  const map = new Map<string, string>();
  for (const resume of resumes) {
    const base = slugifyFilename(resume.title, "yaml", "resume.yaml");
    let filename = base;
    if (used.has(filename)) {
      const dot = base.lastIndexOf(".");
      const stem = dot > 0 ? base.slice(0, dot) : base;
      const ext = dot > 0 ? base.slice(dot) : "";
      let suffix = 2;
      while (used.has(`${stem}_${suffix}${ext}`)) {
        suffix += 1;
      }
      filename = `${stem}_${suffix}${ext}`;
    }
    used.add(filename);
    map.set(resume.id, filename);
  }
  return map;
}

function stemToTitle(filename: string): string {
  return (
    filename
      .replace(/\.(ya?ml)$/i, "")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim() || "Imported Resume"
  );
}

export function mergeFolderResumes(
  localResumes: ResumeRecord[],
  diskFiles: FolderYamlFile[],
  preferDisk = false,
): { merged: ResumeRecord[]; addedCount: number; updatedCount: number; toWrite: ResumeRecord[] } {
  const idToFilename = buildResumeFilenameMap(localResumes);
  const filenameToResumeId = new Map<string, string>();
  for (const [id, filename] of idToFilename.entries()) {
    filenameToResumeId.set(filename.toLowerCase(), id);
  }

  const diskByName = new Map<string, FolderYamlFile>();
  for (const file of diskFiles) {
    diskByName.set(file.filename.toLowerCase(), file);
  }

  let updatedCount = 0;
  let addedCount = 0;
  const matchedDisk = new Set<string>();
  const toWrite: ResumeRecord[] = [];

  const merged: ResumeRecord[] = localResumes.map((resume) => {
    const expectedFilename = (idToFilename.get(resume.id) ?? "resume.yaml").toLowerCase();
    const diskFile = diskByName.get(expectedFilename);
    if (!diskFile) {
      toWrite.push(resume);
      return resume;
    }
    matchedDisk.add(diskFile.filename.toLowerCase());
    if (diskFile.content === resume.yaml) {
      return resume;
    }
    const localTime = Date.parse(resume.updatedAt) || 0;
    if (preferDisk || diskFile.lastModified > localTime) {
      updatedCount += 1;
      return {
        ...resume,
        yaml: diskFile.content,
        updatedAt: new Date(diskFile.lastModified || Date.now()).toISOString(),
      };
    }
    toWrite.push(resume);
    return resume;
  });

  for (const file of diskFiles) {
    const key = file.filename.toLowerCase();
    if (matchedDisk.has(key) || filenameToResumeId.has(key)) continue;
    const created = createResumeRecord(stemToTitle(file.filename), file.content);
    created.updatedAt = new Date(file.lastModified || Date.now()).toISOString();
    merged.push(created);
    addedCount += 1;
  }

  return { merged, addedCount, updatedCount, toWrite };
}

export async function readFolderYamlFiles(
  dirHandle: DirectoryHandleLike,
): Promise<FolderYamlFile[]> {
  const files: FolderYamlFile[] = [];
  for await (const entry of dirHandle.values()) {
    if (entry.kind !== "file" || !/\.(ya?ml)$/i.test(entry.name)) continue;
    const handle = await dirHandle.getFileHandle(entry.name);
    const file = await handle.getFile();
    const content = await file.text();
    files.push({
      filename: entry.name,
      content,
      lastModified: file.lastModified,
    });
  }
  files.sort((a, b) => a.filename.localeCompare(b.filename));
  return files;
}

export async function writeResumesToFolder(
  dirHandle: DirectoryHandleLike,
  allResumes: ResumeRecord[],
  resumesToWrite: ResumeRecord[] = allResumes,
): Promise<number> {
  if (resumesToWrite.length === 0) return 0;
  const filenameMap = buildResumeFilenameMap(allResumes);
  let written = 0;
  for (const resume of resumesToWrite) {
    const filename = filenameMap.get(resume.id);
    if (!filename) continue;
    const handle = await dirHandle.getFileHandle(filename, { create: true });
    const writable = await handle.createWritable();
    await writable.write(resume.yaml);
    await writable.close();
    written += 1;
  }
  return written;
}

export interface FolderSyncSummary {
  addedCount: number;
  updatedCount: number;
  writtenCount: number;
  merged: ResumeRecord[];
}

export async function syncResumesWithFolder(
  dirHandle: DirectoryHandleLike,
  localResumes: ResumeRecord[],
  mode: "both" | "push" | "pull" = "both",
): Promise<FolderSyncSummary> {
  if (mode === "push") {
    const writtenCount = await writeResumesToFolder(dirHandle, localResumes, localResumes);
    return { addedCount: 0, updatedCount: 0, writtenCount, merged: localResumes };
  }

  const diskFiles = await readFolderYamlFiles(dirHandle);
  const { merged, addedCount, updatedCount, toWrite } = mergeFolderResumes(
    localResumes,
    diskFiles,
    mode === "pull",
  );

  const writtenCount = mode === "both" ? await writeResumesToFolder(dirHandle, merged, toWrite) : 0;

  return { addedCount, updatedCount, writtenCount, merged };
}
