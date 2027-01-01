import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { ResumeRecord } from "@/features/resumes/storage/cvStorage";
import {
  isFolderSyncSupported,
  pickSyncDirectory,
  syncResumesWithFolder,
  type DirectoryHandleLike,
} from "@/features/mcp/folderSync";

export interface UseFolderSyncOptions {
  resumes: ResumeRecord[];
  onApplyResumes: (nextResumes: ResumeRecord[]) => void;
}

export function useFolderSync({ resumes, onApplyResumes }: UseFolderSyncOptions) {
  const [supported] = useState<boolean>(() => isFolderSyncSupported());
  const [folderName, setFolderName] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const dirHandleRef = useRef<DirectoryHandleLike | null>(null);
  const resumesRef = useRef(resumes);
  const onApplyResumesRef = useRef(onApplyResumes);

  useEffect(() => {
    resumesRef.current = resumes;
    onApplyResumesRef.current = onApplyResumes;
  });

  const runSync = useCallback(async (mode: "both" | "push" | "pull" = "both") => {
    const handle = dirHandleRef.current;
    if (!handle) return;
    setSyncing(true);
    try {
      const summary = await syncResumesWithFolder(handle, resumesRef.current, mode);
      if (summary.addedCount > 0 || summary.updatedCount > 0) {
        onApplyResumesRef.current(summary.merged);
      }
      const parts: string[] = [];
      if (summary.addedCount > 0) parts.push(`${summary.addedCount} added`);
      if (summary.updatedCount > 0) parts.push(`${summary.updatedCount} updated`);
      if (summary.writtenCount > 0) parts.push(`${summary.writtenCount} written`);
      toast.success(
        parts.length > 0
          ? `Synced "${handle.name}" (${parts.join(", ")})`
          : `"${handle.name}" is up to date`,
      );
    } catch (err) {
      toast.error("Folder sync failed", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSyncing(false);
    }
  }, []);

  const connectFolder = useCallback(async () => {
    if (!supported) {
      toast.error("Folder sync requires a Chromium browser", {
        description: "Use Import YAML / Export ZIP in Firefox or Safari.",
      });
      return;
    }
    try {
      const handle = await pickSyncDirectory();
      dirHandleRef.current = handle;
      setFolderName(handle.name);
      await runSync("both");
    } catch (err) {
      // User cancelled picker — ignore silently.
      if (err instanceof DOMException && err.name === "AbortError") return;
      toast.error("Could not open folder", {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  }, [runSync, supported]);

  const disconnectFolder = useCallback(() => {
    dirHandleRef.current = null;
    setFolderName(null);
    toast.success("Disconnected local folder sync");
  }, []);

  return {
    supported,
    folderName,
    syncing,
    connectFolder,
    disconnectFolder,
    syncNow: () => runSync("both"),
  };
}
