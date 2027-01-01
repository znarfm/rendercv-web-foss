import { describe, it, expect, afterEach, vi } from "vite-plus/test";
import { forAll } from "@/test/property";
import {
  ACCEPTED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  copyResumePhoto,
  deleteResumePhoto,
  getPhotoCacheKey,
  loadResumePhoto,
  sanitizePhotoFilename,
  saveResumePhoto,
} from "./photoStorage";

describe("photoStorage helpers", () => {
  it("exposes supported MIME types and 5 MB limit", () => {
    expect(ACCEPTED_PHOTO_TYPES).toEqual(["image/png", "image/jpeg", "image/webp"]);
    expect(MAX_PHOTO_BYTES).toBe(5 * 1024 * 1024);
  });

  it("sanitizes uploaded photo filenames safely", () => {
    expect(sanitizePhotoFilename("My Headshot (2026).JPG", "image/jpeg")).toBe(
      "my_headshot_2026.jpg",
    );
    expect(sanitizePhotoFilename("C:\\fakepath\\Avatar.png", "image/png")).toBe("avatar.png");
    expect(sanitizePhotoFilename("../../etc/portrait.webp", "image/webp")).toBe("portrait.webp");
    expect(sanitizePhotoFilename("no-extension", "image/webp")).toBe("no-extension.webp");
    expect(sanitizePhotoFilename("...", "image/jpeg")).toBe("profile_photo.jpg");
    expect(sanitizePhotoFilename("weird.gif", "image/png")).toBe("weird.png");
    const longName = `${"a".repeat(60)}.png`;
    expect(sanitizePhotoFilename(longName, "image/png")).toBe(`${"a".repeat(40)}.png`);
  });

  it("never produces path traversal, unsafe chars, oversized stems, or disallowed extensions", () => {
    const mimes = [...ACCEPTED_PHOTO_TYPES, undefined, "application/octet-stream"] as const;
    const expectedExt: Record<string, string> = {
      "image/png": "png",
      "image/jpeg": "jpg",
      "image/webp": "webp",
    };

    forAll(
      120,
      (rng) => ({
        rawName: rng.string(80),
        mime: rng.pick(mimes),
      }),
      ({ rawName, mime }) => {
        const sanitized = sanitizePhotoFilename(rawName, mime);
        expect(sanitized).not.toMatch(/[/\\]/);
        expect(sanitized).not.toBe(".");
        expect(sanitized).not.toBe("..");
        const dot = sanitized.lastIndexOf(".");
        expect(dot).toBeGreaterThan(0);
        const stem = sanitized.slice(0, dot);
        const ext = sanitized.slice(dot + 1);
        expect(stem.length).toBeGreaterThan(0);
        expect(stem.length).toBeLessThanOrEqual(40);
        expect(stem).toMatch(/^[a-z0-9_-]+$/);
        const validExt =
          mime && expectedExt[mime]
            ? ext === expectedExt[mime]
            : ["png", "jpg", "jpeg", "webp"].includes(ext);
        expect(validExt).toBe(true);
      },
    );
  });

  it("computes stable cache keys sensitive to filename and byte contents", () => {
    expect(getPhotoCacheKey(null)).toBe("none");
    expect(getPhotoCacheKey({ filename: "a.png", bytes: new Uint8Array([]) })).toBe("none");

    const k1 = getPhotoCacheKey({ filename: "a.png", bytes: new Uint8Array([1, 2, 3]) });
    const k2 = getPhotoCacheKey({ filename: "a.png", bytes: new Uint8Array([1, 2, 3]) });
    const k3 = getPhotoCacheKey({ filename: "a.png", bytes: new Uint8Array([1, 2, 4]) });
    const k4 = getPhotoCacheKey({ filename: "b.png", bytes: new Uint8Array([1, 2, 3]) });

    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
    expect(k1).not.toBe(k4);
  });
});

interface FakeIdbOptions {
  failPut?: boolean;
  failGet?: boolean;
  failDelete?: boolean;
  store?: Map<string, unknown>;
}

function installFakeIndexedDb(opts: FakeIdbOptions = {}) {
  const data = opts.store ?? new Map<string, unknown>();
  const closeSpy = vi.fn<() => void>();

  const makeTx = () => {
    const tx: Record<string, unknown> = {
      error: null,
      oncomplete: null,
      onerror: null,
      onabort: null,
      objectStore: () => ({
        put: (value: unknown, key: string) => {
          queueMicrotask(() => {
            if (opts.failPut) {
              tx.error = new Error("put failed");
              (tx.onerror as (() => void) | null)?.();
            } else {
              data.set(key, value);
              (tx.oncomplete as (() => void) | null)?.();
            }
          });
        },
        get: (key: string) => {
          const req: Record<string, unknown> = { result: undefined, error: null };
          queueMicrotask(() => {
            if (opts.failGet) {
              req.error = new Error("get failed");
              (req.onerror as (() => void) | null)?.();
            } else {
              req.result = data.get(key);
              (req.onsuccess as (() => void) | null)?.();
            }
          });
          return req;
        },
        delete: (key: string) => {
          queueMicrotask(() => {
            if (opts.failDelete) {
              tx.error = new Error("delete failed");
              (tx.onerror as (() => void) | null)?.();
            } else {
              data.delete(key);
              (tx.oncomplete as (() => void) | null)?.();
            }
          });
        },
      }),
    };
    return tx;
  };

  const fakeIdb = {
    open: () => {
      const db = {
        objectStoreNames: { contains: () => true },
        createObjectStore: () => {},
        transaction: () => makeTx(),
        close: closeSpy,
      };
      const req: Record<string, unknown> = { result: db, error: null };
      queueMicrotask(() => {
        (req.onsuccess as (() => void) | null)?.();
      });
      return req;
    },
  };

  vi.stubGlobal("indexedDB", fakeIdb);
  return { data, closeSpy };
}

describe("photoStorage IndexedDB operations", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("closes db even when save, load, or delete fail", async () => {
    const sample = { filename: "a.png", mimeType: "image/png", bytes: new Uint8Array([1, 2, 3]) };
    const { closeSpy } = installFakeIndexedDb({ failPut: true, failGet: true, failDelete: true });

    await expect(saveResumePhoto("r1", sample)).rejects.toThrow("put failed");
    await expect(loadResumePhoto("r1")).rejects.toThrow("get failed");
    await expect(deleteResumePhoto("r1")).rejects.toThrow("delete failed");
    expect(closeSpy).toHaveBeenCalledTimes(3);
  });

  it("copies an existing photo to a new resume id", async () => {
    const sample = {
      filename: "head.png",
      mimeType: "image/png",
      bytes: new Uint8Array([9, 8, 7]),
    };
    const { data, closeSpy } = installFakeIndexedDb();

    await saveResumePhoto("src", sample);
    const copied = await copyResumePhoto("src", "dst");
    expect(copied).toEqual(sample);
    expect(await loadResumePhoto("dst")).toEqual(sample);
    expect(data.has("src")).toBe(true);
    expect(data.has("dst")).toBe(true);
    expect(await copyResumePhoto("missing", "dst2")).toBeNull();
    expect(data.has("dst2")).toBe(false);
    expect(closeSpy).toHaveBeenCalledTimes(5);
  });
});
