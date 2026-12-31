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

interface ActivePhotoState {
  resumeId: string;
  photo: StoredPhoto | null;
  previewUrl: string | null;
}

export function useResumePhoto(
  activeResumeId: string,
  activeYaml: string | undefined,
  onLoaded: (yaml: string, photo: StoredPhoto | null) => void,
) {
  const [state, setState] = useState<ActivePhotoState>({
    resumeId: "",
    photo: null,
    previewUrl: null,
  });
  const [reloadNonce, setReloadNonce] = useState(0);
  const photoRef = useRef<StoredPhoto | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const activeResumeIdRef = useRef(activeResumeId);
  const mountedRef = useRef(true);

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
    if (!activeYaml) return;
    let cancelled = false;
    const resumeId = activeResumeId;
    const yaml = activeYaml;

    void loadResumePhoto(resumeId)
      .catch(() => null)
      .then((loaded) => {
        if (cancelled) return;
        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
          previewUrlRef.current = null;
        }
        const previewUrl = loaded
          ? URL.createObjectURL(new Blob([loaded.bytes.slice()], { type: loaded.mimeType }))
          : null;
        previewUrlRef.current = previewUrl;
        photoRef.current = loaded;
        setState({ resumeId, photo: loaded, previewUrl });
        onLoaded(yaml, loaded);
      });

    return () => {
      cancelled = true;
    };
    // Intentionally keyed on activeResumeId (and reloadNonce) so in-place form edits don't reload IndexedDB
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeResumeId, reloadNonce, onLoaded]);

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
      setState({ resumeId, photo: stored, previewUrl });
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
    setState({ resumeId, photo: null, previewUrl: null });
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

  return {
    photo: state.resumeId === activeResumeId ? state.photo : null,
    previewUrl: state.resumeId === activeResumeId ? state.previewUrl : null,
    photoRef,
    uploadPhoto,
    removePhoto,
    deletePhotoForResume,
    copyPhotoForResume,
    reloadPhoto,
  };
}
