import * as yaml from "js-yaml";

export interface RenderCVSocial {
  network: string;
  username: string;
}

interface RenderCVExperience {
  company: string;
  position: string;
  date: string;
  location?: string;
  highlights?: string[];
}

interface RenderCVEducation {
  institution: string;
  degree?: string;
  area?: string;
  date?: string;
  location?: string;
  highlights?: string[];
}

interface RenderCVSections {
  experience?: RenderCVExperience[];
  education?: RenderCVEducation[];
  [key: string]: unknown;
}

export interface RenderCVFormModel {
  cv: {
    name: string;
    headline?: string;
    location?: string;
    email?: string | string[];
    phone?: string | string[];
    website?: string | string[];
    photo?: string;
    social_networks?: RenderCVSocial[];
    sections?: RenderCVSections;
    [key: string]: unknown;
  };
  design: {
    theme: string;
    [key: string]: unknown;
  };
  locale?: Record<string, unknown>;
  settings?: Record<string, unknown>;
  [key: string]: unknown;
}

export type EditorTab = "CV" | "Design" | "Locale" | "Settings";

export type SplitYamlKey = "design" | "locale" | "settings";

const SPLIT_YAML_KEYS: readonly SplitYamlKey[] = ["design", "locale", "settings"];

export type MergeSplitYamlResult =
  | { kind: "full" }
  | { kind: "split"; model: RenderCVFormModel; appliedKeys: SplitYamlKey[] }
  | { kind: "error"; error: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const MULTI_VALUE_CV_FIELDS = ["email", "phone", "website"] as const;

function normalizeMultiValueField(value: unknown): string | string[] | undefined {
  if (Array.isArray(value)) {
    const items = value
      .filter(
        (item): item is string | number => typeof item === "string" || typeof item === "number",
      )
      .map((item) => String(item).trim())
      .filter((item) => item.length > 0);
    if (items.length === 0) return undefined;
    return items.length === 1 ? items[0] : items;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

function cleanCvFields(cv: RenderCVFormModel["cv"]): RenderCVFormModel["cv"] {
  const cleaned: RenderCVFormModel["cv"] = { ...cv };
  for (const field of MULTI_VALUE_CV_FIELDS) {
    const normalized = normalizeMultiValueField(cleaned[field]);
    if (normalized !== undefined) {
      cleaned[field] = normalized;
    } else {
      delete cleaned[field];
    }
  }
  if (typeof cleaned.photo === "string") {
    const trimmed = cleaned.photo.trim();
    if (trimmed) {
      cleaned.photo = trimmed;
    } else {
      delete cleaned.photo;
    }
  } else if (cleaned.photo === undefined || cleaned.photo === null) {
    delete cleaned.photo;
  }
  return cleaned;
}

function normalizeCvFields(rawCv: Record<string, unknown>): RenderCVFormModel["cv"] {
  const socialNetworks = Array.isArray(rawCv.social_networks)
    ? rawCv.social_networks.filter(isPlainObject)
    : [];
  const customConnections = Array.isArray(rawCv.custom_connections)
    ? rawCv.custom_connections.filter(isPlainObject)
    : undefined;
  const next: RenderCVFormModel["cv"] = {
    ...rawCv,
    name: typeof rawCv.name === "string" ? rawCv.name : "",
    headline: typeof rawCv.headline === "string" ? rawCv.headline : "",
    location: typeof rawCv.location === "string" ? rawCv.location : "",
    social_networks: socialNetworks as unknown as RenderCVSocial[],
    sections: isPlainObject(rawCv.sections) ? rawCv.sections : {},
  };
  if (rawCv.custom_connections !== undefined) {
    if (customConnections && customConnections.length > 0) {
      next.custom_connections = customConnections;
    } else {
      delete next.custom_connections;
    }
  }
  return cleanCvFields(next);
}

function normalizeDesignFields(
  rawDesign: Record<string, unknown> | undefined,
  fallbackTheme = "classic",
): RenderCVFormModel["design"] {
  return {
    ...rawDesign,
    theme:
      typeof rawDesign?.theme === "string" && rawDesign.theme.trim()
        ? rawDesign.theme
        : fallbackTheme,
  };
}

function normalizeLocaleFields(rawLocale: Record<string, unknown>): Record<string, unknown> {
  return {
    ...rawLocale,
    language:
      typeof rawLocale.language === "string" && rawLocale.language.trim()
        ? rawLocale.language
        : "english",
  };
}

function dumpYaml(data: unknown): string {
  return yaml.dump(data, { indent: 2, lineWidth: -1, noRefs: true });
}

export function yamlToModel(yamlStr: string): {
  model: RenderCVFormModel | null;
  error: string | null;
} {
  try {
    const raw = yaml.load(yamlStr);
    if (!isPlainObject(raw) || !("cv" in raw)) {
      return { model: null, error: "YAML missing required 'cv' root property." };
    }

    if (!isPlainObject(raw.cv)) {
      return { model: null, error: "'cv' section must be an object." };
    }
    if (raw.design !== undefined && !isPlainObject(raw.design)) {
      return { model: null, error: "'design' section must be an object." };
    }
    if (raw.locale !== undefined && !isPlainObject(raw.locale)) {
      return { model: null, error: "'locale' section must be an object." };
    }
    if (raw.settings !== undefined && !isPlainObject(raw.settings)) {
      return { model: null, error: "'settings' section must be an object." };
    }

    const rawCv = raw.cv;
    const rawDesign = raw.design;
    const rawLocale = raw.locale;
    const rawSettings = raw.settings;

    const model: RenderCVFormModel = {
      ...raw,
      cv: normalizeCvFields(rawCv),
      design: normalizeDesignFields(rawDesign),
      locale:
        rawLocale && Object.keys(rawLocale).length > 0
          ? normalizeLocaleFields(rawLocale)
          : undefined,
      settings: rawSettings && Object.keys(rawSettings).length > 0 ? rawSettings : undefined,
    };

    return { model, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { model: null, error: `YAML syntax error: ${msg}` };
  }
}

export function modelToYaml(model: RenderCVFormModel): string {
  const { cv, design, locale, settings, ...rest } = model;
  const clean: Record<string, unknown> = {
    ...rest,
    cv: cleanCvFields(cv),
    design,
  };
  if (locale && Object.keys(locale).length > 0) {
    clean.locale = normalizeLocaleFields(locale);
  }
  if (settings && Object.keys(settings).length > 0) {
    clean.settings = settings;
  }
  return dumpYaml(clean);
}

// Slice tab-specific object to YAML snippet
export function getTabYaml(model: RenderCVFormModel, tab: EditorTab): string {
  let slice: unknown;
  if (tab === "CV") slice = { cv: cleanCvFields(model.cv) };
  else if (tab === "Design") slice = { design: model.design };
  else if (tab === "Locale") {
    slice = {
      locale:
        model.locale && Object.keys(model.locale).length > 0
          ? normalizeLocaleFields(model.locale)
          : { language: "english" },
    };
  } else if (tab === "Settings") {
    slice = { settings: model.settings || {} };
  }

  return dumpYaml(slice);
}

// Update model from tab-specific YAML snippet
export function updateModelFromTabYaml(
  currentModel: RenderCVFormModel,
  tab: EditorTab,
  tabYaml: string,
): { model: RenderCVFormModel | null; error: string | null } {
  try {
    const parsed = yaml.load(tabYaml);
    if (!isPlainObject(parsed)) {
      return { model: null, error: `Invalid ${tab} YAML format.` };
    }

    const nextModel = { ...currentModel };

    if (tab === "CV") {
      const cvData = "cv" in parsed ? parsed.cv : parsed;
      if (!isPlainObject(cvData)) {
        return { model: null, error: "CV section must be an object." };
      }
      nextModel.cv = normalizeCvFields(cvData);
    } else if (tab === "Design") {
      const designData = "design" in parsed ? parsed.design : parsed;
      if (!isPlainObject(designData)) {
        return { model: null, error: "Design section must be an object." };
      }
      nextModel.design = normalizeDesignFields(designData, currentModel.design?.theme || "classic");
    } else if (tab === "Locale") {
      const localeData = "locale" in parsed ? parsed.locale : parsed;
      if (!isPlainObject(localeData)) {
        return { model: null, error: "Locale section must be an object." };
      }
      if (Object.keys(localeData).length > 0) {
        nextModel.locale = normalizeLocaleFields(localeData);
      } else {
        delete nextModel.locale;
      }
    } else if (tab === "Settings") {
      const settingsData = "settings" in parsed ? parsed.settings : parsed;
      if (!isPlainObject(settingsData)) {
        return { model: null, error: "Settings section must be an object." };
      }
      if (Object.keys(settingsData).length > 0) {
        nextModel.settings = { ...settingsData };
      } else {
        delete nextModel.settings;
      }
    }

    return { model: nextModel, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { model: null, error: `${tab} YAML error: ${msg}` };
  }
}

export function mergeSplitYaml(model: RenderCVFormModel, yamlStr: string): MergeSplitYamlResult {
  let raw: unknown;
  try {
    raw = yaml.load(yamlStr);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { kind: "error", error: `YAML syntax error: ${msg}` };
  }

  if (!isPlainObject(raw)) {
    return {
      kind: "error",
      error: "YAML must be an object with 'cv' or one of: design, locale, settings.",
    };
  }

  if ("cv" in raw) {
    return { kind: "full" };
  }

  const keys = Object.keys(raw);
  if (keys.length === 0) {
    return {
      kind: "error",
      error: "YAML missing 'cv' or any of: design, locale, settings.",
    };
  }

  const unsupported = keys.filter((key) => !SPLIT_YAML_KEYS.includes(key as SplitYamlKey));
  if (unsupported.length > 0) {
    return {
      kind: "error",
      error: `Unsupported top-level key(s): ${unsupported.join(", ")}. Expected 'cv' or design/locale/settings.`,
    };
  }

  const appliedKeys = SPLIT_YAML_KEYS.filter((key) => key in raw);
  const nextModel: RenderCVFormModel = { ...model };

  for (const key of appliedKeys) {
    const section = raw[key];
    if (!isPlainObject(section)) {
      return { kind: "error", error: `'${key}' section must be an object.` };
    }

    if (key === "design") {
      nextModel.design = normalizeDesignFields(section, model.design?.theme || "classic");
    } else if (key === "locale") {
      if (Object.keys(section).length > 0) {
        nextModel.locale = normalizeLocaleFields(section);
      } else {
        delete nextModel.locale;
      }
    } else if (key === "settings") {
      if (Object.keys(section).length > 0) {
        nextModel.settings = { ...section };
      } else {
        delete nextModel.settings;
      }
    }
  }

  return { kind: "split", model: nextModel, appliedKeys };
}
