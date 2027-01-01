import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ACCEPTED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  copyResumePhoto,
  deleteResumePhoto,
  loadResumePhoto,
  sanitizePhotoFilename,
  saveResumePhoto,
  type StoredPhoto,
} from "@/features/resumes/storage/photoStorage";

type ActivePhotoState =
  | { status: "empty"; resumeId: string }
  | { status: "loaded"; resumeId: string; photo: StoredPhoto; previewUrl: string };

export function useResumePhoto(
  activeResumeId: string,
  activeYaml: string | undefined,
  onLoaded: (yaml: string, photo: StoredPhoto | null) => void,
) {
  const [state, setState] = useState<ActivePhotoState>({ status: "empty", resumeId: "" });
  const [reloadNonce, setReloadNonce] = useState(0);
  const photoRef = useRef<StoredPhoto | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const activeResumeIdRef = useRef(activeResumeId);
  const activeYamlRef = useRef(activeYaml);
  const mountedRef = useRef(true);
  const hasActiveYaml = Boolean(activeYaml);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    activeResumeIdRef.current = activeResumeId;
  }, [activeResumeId]);

  useEffect(() => {
    activeYamlRef.current = activeYaml;
  }, [activeYaml]);

  useEffect(() => {
    if (!hasActiveYaml) return;
    let cancelled = false;
    const resumeId = activeResumeId;
    const yaml = activeYamlRef.current;
    if (!yaml) return;

    void loadResumePhoto(resumeId)
      .catch(() => null)
      .then((loaded) => {
        if (cancelled) return;
        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
          previewUrlRef.current = null;
        }
        if (loaded) {
          const previewUrl = URL.createObjectURL(
            new Blob([loaded.bytes.slice()], { type: loaded.mimeType }),
          );
          previewUrlRef.current = previewUrl;
          photoRef.current = loaded;
          setState({ status: "loaded", resumeId, photo: loaded, previewUrl });
        } else {
          photoRef.current = null;
          setState({ status: "empty", resumeId });
        }
        onLoaded(yaml, loaded);
      });

    return () => {
      cancelled = true;
    };
  }, [activeResumeId, hasActiveYaml, reloadNonce, onLoaded]);

  const uploadPhoto = async (
    file: File,
    onApplied: (filename: string, stored: StoredPhoto) => void,
  ) => {
    if (!ACCEPTED_PHOTO_TYPES.includes(file.type as (typeof ACCEPTED_PHOTO_TYPES)[number])) {
      toast.error("Unsupported image type", {
        description: "Please upload a PNG, JPEG, or WebP image.",
      });
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error("Image too large", {
        description: "Please choose an image smaller than 5 MB.",
      });
      return;
    }

    const resumeId = activeResumeIdRef.current;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const filename = sanitizePhotoFilename(file.name, file.type);
      const stored: StoredPhoto = { filename, mimeType: file.type, bytes };
      await saveResumePhoto(resumeId, stored);

      if (!mountedRef.current || resumeId !== activeResumeIdRef.current) {
        return;
      }

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      const previewUrl = URL.createObjectURL(new Blob([bytes.slice()], { type: file.type }));
      previewUrlRef.current = previewUrl;
      photoRef.current = stored;
      setState({ status: "loaded", resumeId, photo: stored, previewUrl });
      onApplied(filename, stored);
      toast.success(`Uploaded "${filename}"`);
    } catch (err) {
      toast.error("Photo upload failed", {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const removePhoto = (onRemoved: () => void) => {
    const resumeId = activeResumeIdRef.current;
    void deleteResumePhoto(resumeId).catch((err: unknown) => {
      toast.error("Failed to remove stored photo", {
        description: err instanceof Error ? err.message : String(err),
      });
    });
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    photoRef.current = null;
    setState({ status: "empty", resumeId });
    onRemoved();
    toast.success("Removed photo");
  };

  const deletePhotoForResume = (id: string) => {
    void deleteResumePhoto(id).catch(() => {});
  };

  const copyPhotoForResume = async (fromId: string, toId: string): Promise<StoredPhoto | null> => {
    const copied = await copyResumePhoto(fromId, toId);
    if (copied && toId === activeResumeIdRef.current) {
      setReloadNonce((n) => n + 1);
    }
    return copied;
  };

  const reloadPhoto = () => {
    setReloadNonce((n) => n + 1);
  };

  const isLoadedForActive = state.status === "loaded" && state.resumeId === activeResumeId;

  return {
    photo: isLoadedForActive ? state.photo : null,
    previewUrl: isLoadedForActive ? state.previewUrl : null,
    photoRef,
    uploadPhoto,
    removePhoto,
    deletePhotoForResume,
    copyPhotoForResume,
    reloadPhoto,
  };
}
