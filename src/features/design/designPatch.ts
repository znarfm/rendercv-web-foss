export type DesignRecord = Record<string, any>;

export type DesignPatchFn = (path: readonly string[], patch: DesignRecord) => void;

export interface DesignSectionProps {
  design: DesignRecord;
  onPatch: DesignPatchFn;
}

export function patchDesignPath<T extends DesignRecord>(
  design: T,
  path: readonly string[],
  patch: DesignRecord,
): T {
  if (path.length === 0) {
    return { ...design, ...patch };
  }
  const [head, ...rest] = path;
  return {
    ...design,
    [head]: patchDesignPath(design[head] || {}, rest, patch),
  };
}
