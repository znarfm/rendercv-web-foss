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

type FolderSyncState =
  | { status: "unsupported" }
  | { status: "disconnected" }
  | { status: "connected"; handle: DirectoryHandleLike; syncing: boolean };

export function useFolderSync({ resumes, onApplyResumes }: UseFolderSyncOptions) {
  const [state, setState] = useState<FolderSyncState>(() =>
    isFolderSyncSupported() ? { status: "disconnected" } : { status: "unsupported" },
  );
  const stateRef = useRef<FolderSyncState>(state);
  const resumesRef = useRef(resumes);
  const onApplyResumesRef = useRef(onApplyResumes);

  useEffect(() => {
    stateRef.current = state;
    resumesRef.current = resumes;
    onApplyResumesRef.current = onApplyResumes;
  });

  const runSync = useCallback(async (mode: "both" | "push" | "pull" = "both") => {
    const current = stateRef.current;
    if (current.status !== "connected") return;
    const { handle } = current;
    setState((prev) =>
      prev.status === "connected" && prev.handle === handle ? { ...prev, syncing: true } : prev,
    );
    try {
      const summary = await syncResumesWithFolder(handle, resumesRef.current, mode);
      const latest = stateRef.current;
      if (latest.status !== "connected" || latest.handle !== handle) return;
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
      const latest = stateRef.current;
      if (latest.status !== "connected" || latest.handle !== handle) return;
      toast.error("Folder sync failed", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setState((prev) =>
        prev.status === "connected" && prev.handle === handle ? { ...prev, syncing: false } : prev,
      );
    }
  }, []);

  const connectFolder = useCallback(async () => {
    if (stateRef.current.status === "unsupported") {
      toast.error("Folder sync requires a Chromium browser", {
        description: "Use Import YAML / Export ZIP in Firefox or Safari.",
      });
      return;
    }
    try {
      const handle = await pickSyncDirectory();
      const connected: FolderSyncState = { status: "connected", handle, syncing: false };
      stateRef.current = connected;
      setState(connected);
      await runSync("both");
    } catch (err) {
      // User cancelled picker — ignore silently.
      if (err instanceof DOMException && err.name === "AbortError") return;
      toast.error("Could not open folder", {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  }, [runSync]);

  const disconnectFolder = useCallback(() => {
    if (stateRef.current.status === "unsupported") return;
    const disconnected: FolderSyncState = { status: "disconnected" };
    stateRef.current = disconnected;
    setState(disconnected);
    toast.success("Disconnected local folder sync");
  }, []);

  return {
    supported: state.status !== "unsupported",
    folderName: state.status === "connected" ? state.handle.name : null,
    syncing: state.status === "connected" ? state.syncing : false,
    connectFolder,
    disconnectFolder,
    syncNow: () => runSync("both"),
  };
}
