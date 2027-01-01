export function slugifyFilename(title: string | undefined, ext: string, fallback: string): string {
  const trimmed = title?.trim();
  if (!trimmed) return fallback;
  const cleanExt = ext.replace(/^\./, "");
  const slug = trimmed
    .toLowerCase()
    .replace(/[\\/:*?"<>|]+/g, "_")
    .replace(/\.\.+/g, ".")
    .replace(/\s+/g, "_")
    .replace(/^[_.-]+|[_.-]+$/g, "");
  if (!slug) return fallback;
  return `${slug}.${cleanExt}`;
}

export function downloadUrl(url: string, filename: string): void {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  downloadUrl(url, filename);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function downloadText(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  downloadBlob(blob, filename);
}
