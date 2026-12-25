import { describe, it, expect } from "vite-plus/test";
import {
  ACCEPTED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  getPhotoCacheKey,
  sanitizePhotoFilename,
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
