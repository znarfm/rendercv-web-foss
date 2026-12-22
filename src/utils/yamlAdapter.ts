import * as yaml from "js-yaml";

export interface RenderCVSocial {
  network: string;
  username: string;
}

export interface RenderCVExperience {
  company: string;
  position: string;
  date: string;
  location?: string;
  highlights?: string[];
}

export interface RenderCVEducation {
  institution: string;
  degree?: string;
  area?: string;
  date?: string;
  location?: string;
  highlights?: string[];
}

export interface RenderCVSections {
  experience?: RenderCVExperience[];
  education?: RenderCVEducation[];
  [key: string]: unknown;
}

export interface RenderCVFormModel {
  cv: {
    name: string;
    headline?: string;
    location?: string;
    email?: string;
    phone?: string;
    website?: string;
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

function dumpYaml(data: unknown): string {
  return yaml.dump(data, { indent: 2, lineWidth: -1, noRefs: true });
}

export function yamlToModel(yamlStr: string): {
  model: RenderCVFormModel | null;
  error: string | null;
} {
  try {
    const raw = yaml.load(yamlStr);
    if (!raw || typeof raw !== "object" || !("cv" in raw)) {
      return { model: null, error: "YAML missing required 'cv' root property." };
    }

    const doc = raw as Record<string, any>;
    const model: RenderCVFormModel = {
      ...doc,
      cv: {
        name: doc.cv?.name || "",
        headline: doc.cv?.headline || "",
        location: doc.cv?.location || "",
        email: doc.cv?.email || "",
        phone: doc.cv?.phone || "",
        website: doc.cv?.website || "",
        social_networks: Array.isArray(doc.cv?.social_networks) ? doc.cv.social_networks : [],
        sections: doc.cv?.sections || {},
        ...doc.cv,
      },
      design: {
        theme: doc.design?.theme || "classic",
        ...doc.design,
      },
      locale:
        doc.locale && Object.keys(doc.locale).length > 0
          ? { language: "english", ...doc.locale }
          : undefined,
      settings: doc.settings && Object.keys(doc.settings).length > 0 ? doc.settings : undefined,
    };

    return { model, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { model: null, error: `YAML syntax error: ${msg}` };
  }
}

export function modelToYaml(model: RenderCVFormModel): string {
  const clean: Record<string, any> = {
    cv: model.cv,
    design: model.design,
  };
  if (model.locale && Object.keys(model.locale).length > 0) {
    clean.locale = {
      language: (model.locale as any).language || "english",
      ...model.locale,
    };
  }
  if (model.settings && Object.keys(model.settings).length > 0) {
    clean.settings = model.settings;
  }
  return dumpYaml(clean);
}

// Slice tab-specific object to YAML snippet
export function getTabYaml(model: RenderCVFormModel, tab: EditorTab): string {
  let slice: unknown;
  if (tab === "CV") slice = { cv: model.cv };
  else if (tab === "Design") slice = { design: model.design };
  else if (tab === "Locale") {
    slice = {
      locale:
        model.locale && Object.keys(model.locale).length > 0
          ? { language: "english", ...model.locale }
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
    const parsed = yaml.load(tabYaml) as Record<string, any>;
    if (!parsed || typeof parsed !== "object") {
      return { model: null, error: `Invalid ${tab} YAML format.` };
    }

    const nextModel = { ...currentModel };

    if (tab === "CV") {
      const cvData = "cv" in parsed ? parsed.cv : parsed;
      if (!cvData || typeof cvData !== "object")
        return { model: null, error: "CV section must be an object." };
      nextModel.cv = { ...cvData };
    } else if (tab === "Design") {
      const designData = "design" in parsed ? parsed.design : parsed;
      if (!designData || typeof designData !== "object")
        return { model: null, error: "Design section must be an object." };
      nextModel.design = { ...designData };
    } else if (tab === "Locale") {
      const localeData = "locale" in parsed ? parsed.locale : parsed;
      if (localeData && typeof localeData === "object" && Object.keys(localeData).length > 0) {
        nextModel.locale = { language: "english", ...localeData };
      } else {
        delete nextModel.locale;
      }
    } else if (tab === "Settings") {
      const settingsData = "settings" in parsed ? parsed.settings : parsed;
      if (
        settingsData &&
        typeof settingsData === "object" &&
        Object.keys(settingsData).length > 0
      ) {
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
