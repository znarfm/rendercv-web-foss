export interface StoredPhoto {
  filename: string;
  mimeType: string;
  bytes: Uint8Array;
}

const DB_NAME = "rendercv_photos_v1";
const STORE_NAME = "photos";
const DB_VERSION = 1;

const MIME_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export const ACCEPTED_PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

export function sanitizePhotoFilename(name: string, mimeType?: string): string {
  const base = name.split(/[/\\]/).pop() ?? "";
  const dotIdx = base.lastIndexOf(".");
  const rawStem = dotIdx > 0 ? base.slice(0, dotIdx) : base;
  const rawExt = dotIdx > 0 ? base.slice(dotIdx + 1).toLowerCase() : "";

  const cleanStem =
    rawStem
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40) || "profile_photo";

  const extFromMime = mimeType ? MIME_EXTENSIONS[mimeType.toLowerCase()] : undefined;
  const allowedExt = ["png", "jpg", "jpeg", "webp"].includes(rawExt) ? rawExt : undefined;
  const ext = extFromMime ?? allowedExt ?? "png";

  return `${cleanStem}.${ext}`;
}

export function getPhotoCacheKey(photo?: { filename: string; bytes: Uint8Array } | null): string {
  if (!photo || photo.bytes.byteLength === 0) return "none";
  // FNV-1a 32-bit hash over bytes for fast cache invalidation
  let hash = 0x811c9dc5;
  const view = photo.bytes;
  for (let i = 0; i < view.byteLength; i += 1) {
    hash ^= view[i];
    hash = Math.imul(hash, 0x01000193);
  }
  return `${photo.filename}:${view.byteLength}:${(hash >>> 0).toString(16)}`;
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open photo storage."));
    request.onblocked = () => reject(new Error("Photo storage upgrade blocked by another tab."));
  });
}

export async function saveResumePhoto(resumeId: string, photo: StoredPhoto): Promise<void> {
  const db = await openDb();
  if (!db) return;

  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(
        {
          filename: photo.filename,
          mimeType: photo.mimeType,
          bytes: photo.bytes.slice(),
        },
        resumeId,
      );
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to save photo."));
      tx.onabort = () => reject(tx.error ?? new Error("Photo save aborted."));
    });
  } finally {
    db.close();
  }
}

export async function loadResumePhoto(resumeId: string): Promise<StoredPhoto | null> {
  const db = await openDb();
  if (!db) return null;

  try {
    return await new Promise<StoredPhoto | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(resumeId);
      request.onsuccess = () => {
        const value = request.result as
          | { filename?: unknown; mimeType?: unknown; bytes?: unknown }
          | undefined;
        if (
          value &&
          typeof value.filename === "string" &&
          typeof value.mimeType === "string" &&
          value.bytes instanceof Uint8Array
        ) {
          resolve({
            filename: value.filename,
            mimeType: value.mimeType,
            bytes: value.bytes,
          });
        } else {
          resolve(null);
        }
      };
      request.onerror = () => reject(request.error ?? new Error("Failed to load photo."));
    });
  } finally {
    db.close();
  }
}

export async function deleteResumePhoto(resumeId: string): Promise<void> {
  const db = await openDb();
  if (!db) return;

  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(resumeId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to delete photo."));
      tx.onabort = () => reject(tx.error ?? new Error("Photo delete aborted."));
    });
  } finally {
    db.close();
  }
}

export async function copyResumePhoto(
  fromResumeId: string,
  toResumeId: string,
): Promise<StoredPhoto | null> {
  const photo = await loadResumePhoto(fromResumeId);
  if (!photo) return null;
  if (fromResumeId !== toResumeId) {
    await saveResumePhoto(toResumeId, photo);
  }
  return photo;
}
