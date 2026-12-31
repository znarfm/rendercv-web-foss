import type { ThemeDefaults } from "./themeDefaults";

export type DesignRecord = Record<string, any>;

export type DesignPatchFn = (path: readonly string[], patch: DesignRecord) => void;

export interface DesignSectionProps {
  design: DesignRecord;
  defaults: ThemeDefaults;
  onPatch: DesignPatchFn;
}

function isPlainObject(value: unknown): value is DesignRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function patchDesignPath<T extends DesignRecord>(
  design: T,
  path: readonly string[],
  patch: DesignRecord,
): T {
  const base = isPlainObject(design) ? design : ({} as T);
  if (path.length === 0) {
    return { ...base, ...patch };
  }
  const [head, ...rest] = path;
  const nextChild = isPlainObject(base[head]) ? base[head] : {};
  return {
    ...base,
    [head]: patchDesignPath(nextChild, rest, patch),
  };
}
