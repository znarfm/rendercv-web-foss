import { RENDERCV_FONTS_CDN_PREFIX } from "@/config/fonts";

export const ASSET_CACHE_PREFIX = "rendercv-wasm-assets-";
export const ASSET_CACHE_NAME = `${ASSET_CACHE_PREFIX}v1`;

const IMMUTABLE_CACHE_PREFIXES = [
  "https://cdn.jsdelivr.net/pyodide/v0.29.3/",
  "https://cdn.jsdelivr.net/npm/@myriaddreamin/typst-ts-web-compiler@0.7.0/",
  "https://cdn.jsdelivr.net/gh/typst/typst-assets@v0.13.1/",
  "https://cdn.jsdelivr.net/gh/typst/typst-dev-assets@v0.13.1/",
  RENDERCV_FONTS_CDN_PREFIX,
  "https://files.pythonhosted.org/packages/",
  "https://packages.typst.org/",
];

const SWR_CACHE_PREFIXES = ["https://pypi.org/pypi/"];

function isCacheableImmutableUrl(url: string): boolean {
  return IMMUTABLE_CACHE_PREFIXES.some((prefix) => url.startsWith(prefix));
}

function isCacheableSwrUrl(url: string): boolean {
  return SWR_CACHE_PREFIXES.some((prefix) => url.startsWith(prefix));
}

async function cleanupOldAssetCaches(): Promise<void> {
  if (typeof caches === "undefined" || typeof caches.keys !== "function") return;
  try {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith(ASSET_CACHE_PREFIX) && key !== ASSET_CACHE_NAME)
        .map((key) => caches.delete(key)),
    );
  } catch {
    // Non-fatal: cache cleanup is best-effort.
  }
}

export function installAssetCacheFetch(): void {
  if (typeof caches === "undefined" || typeof globalThis.fetch !== "function") return;
  void cleanupOldAssetCaches();

  const nativeFetch = globalThis.fetch.bind(globalThis);

  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    const url =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;

    const isImmutable = isCacheableImmutableUrl(url);
    const isSwr = !isImmutable && isCacheableSwrUrl(url);

    if (method.toUpperCase() !== "GET" || (!isImmutable && !isSwr)) {
      return nativeFetch(input, init);
    }

    try {
      const cache = await caches.open(ASSET_CACHE_NAME);
      const cached = await cache.match(url);
      if (cached) {
        if (isSwr) {
          void nativeFetch(input, init)
            .then((fresh) => {
              if (fresh.ok) {
                return cache.put(url, fresh);
              }
            })
            .catch(() => {
              // Ignore background refresh failures; cached metadata was already served.
            });
        }
        return cached;
      }

      const response = await nativeFetch(input, init);
      if (response.ok) {
        void cache.put(url, response.clone()).catch(() => {});
      }
      return response;
    } catch {
      return nativeFetch(input, init);
    }
  };
}
