import { describe, it, expect } from "vite-plus/test";
import { forAll } from "@/test/property";
import {
  yamlToModel,
  modelToYaml,
  getTabYaml,
  updateModelFromTabYaml,
  mergeSplitYaml,
  type RenderCVFormModel,
} from "./yamlAdapter";

const SAMPLE_YAML = `cv:
  name: Meinard Francisco
  headline: Software Developer
  location: Antipolo
  email: meinard@example.com
  phone: "+1 555 123 4567"
  website: https://example.com
  social_networks:
    - network: GitHub
      username: znarfm
  sections:
    experience:
      - company: Make Technology Inc.
        position: Software Developer Intern
        date: 2024-01 to Present
        highlights:
          - Built fast APIs
design:
  theme: engineeringresumes
`;

describe("tab-scoped YAML editing", () => {
  it("extracts CV slice and updates it cleanly", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    expect(model).not.toBeNull();

    const cvYaml = getTabYaml(model as RenderCVFormModel, "CV");
    expect(cvYaml).toContain("Meinard Francisco");
    expect(cvYaml).not.toContain("theme: engineeringresumes");

    const updatedCvYaml = cvYaml.replace("Meinard Francisco", "Jane Doe");
    const res = updateModelFromTabYaml(model as RenderCVFormModel, "CV", updatedCvYaml);
    expect(res.error).toBeNull();
    expect(res.model?.cv.name).toBe("Jane Doe");
    expect(res.model?.design.theme).toBe("engineeringresumes");
  });

  it("extracts Design slice and updates it cleanly", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    const designYaml = getTabYaml(model as RenderCVFormModel, "Design");
    expect(designYaml).toContain("engineeringresumes");
    expect(designYaml).not.toContain("Meinard Francisco");

    const updatedDesign = designYaml.replace("engineeringresumes", "moderncv");
    const res = updateModelFromTabYaml(model as RenderCVFormModel, "Design", updatedDesign);
    expect(res.error).toBeNull();
    expect(res.model?.design.theme).toBe("moderncv");
    expect(res.model?.cv.name).toBe("Meinard Francisco");
  });
});

describe("multi-value contact fields and photo", () => {
  it("keeps single-value email, phone, and website as clean strings", () => {
    const { model, error } = yamlToModel(SAMPLE_YAML);
    expect(error).toBeNull();
    expect(model?.cv.email).toBe("meinard@example.com");
    expect(model?.cv.phone).toBe("+1 555 123 4567");
    expect(model?.cv.website).toBe("https://example.com");

    const out = modelToYaml(model as RenderCVFormModel);
    expect(out).toContain("email: meinard@example.com");
    expect(out).toContain("phone: +1 555 123 4567");
    expect(out).toContain("website: https://example.com");
  });

  it("serializes multiple values as YAML string arrays", () => {
    const multiYaml = `cv:
  name: Jane Doe
  email:
    - jane@work.com
    - jane@personal.com
  phone:
    - "+1 555 000 1111"
    - "+1 555 000 2222"
  website:
    - https://jane.dev
    - https://github.com/jane
design:
  theme: classic
`;
    const { model, error } = yamlToModel(multiYaml);
    expect(error).toBeNull();
    expect(model?.cv.email).toEqual(["jane@work.com", "jane@personal.com"]);
    expect(model?.cv.phone).toEqual(["+1 555 000 1111", "+1 555 000 2222"]);
    expect(model?.cv.website).toEqual(["https://jane.dev", "https://github.com/jane"]);

    const out = modelToYaml(model as RenderCVFormModel);
    expect(out).toContain("- jane@work.com");
    expect(out).toContain("- jane@personal.com");
    expect(out).toContain("- https://jane.dev");
    expect(out).toContain("- https://github.com/jane");
  });

  it("collapses single-element arrays to strings and omits empty values", () => {
    const messyYaml = `cv:
  name: Jane Doe
  email:
    - "   "
    - jane@only.com
    - ""
  phone:
    - ""
    - "   "
  website: []
  photo: "   "
design:
  theme: classic
`;
    const { model, error } = yamlToModel(messyYaml);
    expect(error).toBeNull();
    expect(model?.cv.email).toBe("jane@only.com");
    expect(model?.cv.phone).toBeUndefined();
    expect(model?.cv.website).toBeUndefined();
    expect(model?.cv.photo).toBeUndefined();

    const out = modelToYaml({
      cv: {
        name: "Jane Doe",
        email: ["jane@only.com", ""],
        phone: ["", "   "],
        website: "",
        photo: "   ",
      },
      design: { theme: "classic" },
    });
    expect(out).toContain("email: jane@only.com");
    expect(out).not.toContain("phone:");
    expect(out).not.toContain("website:");
    expect(out).not.toContain("photo:");
  });

  it("preserves non-empty photo URL", () => {
    const { model } = yamlToModel(`cv:
  name: Jane Doe
  photo: https://example.com/avatar.jpg
design:
  theme: classic
`);
    expect(model?.cv.photo).toBe("https://example.com/avatar.jpg");
    expect(modelToYaml(model as RenderCVFormModel)).toContain(
      "photo: https://example.com/avatar.jpg",
    );
  });

  it("normalizes multi-value fields when updating CV tab YAML", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    const res = updateModelFromTabYaml(
      model as RenderCVFormModel,
      "CV",
      `cv:\n  name: Jane\n  email:\n    - a@b.com\n    - ""\n  phone: []\n`,
    );
    expect(res.error).toBeNull();
    expect(res.model?.cv.email).toBe("a@b.com");
    expect(res.model?.cv.phone).toBeUndefined();
  });
});

describe("mergeSplitYaml", () => {
  it("returns full when cv top-level key is present", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    const result = mergeSplitYaml(model as RenderCVFormModel, SAMPLE_YAML);
    expect(result).toEqual({ kind: "full" });
  });

  it("merges design-only YAML into active model", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    const result = mergeSplitYaml(
      model as RenderCVFormModel,
      `design:\n  theme: moderncv\n  page:\n    size: a4\n`,
    );
    expect(result).toMatchObject({
      kind: "split",
      appliedKeys: ["design"],
      model: {
        cv: { name: "Meinard Francisco" },
        design: { theme: "moderncv", page: { size: "a4" } },
      },
    });
  });

  it("preserves existing theme when design split YAML omits theme", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    const result = mergeSplitYaml(
      model as RenderCVFormModel,
      `design:\n  colors:\n    name: rgb(0, 0, 255)\n`,
    );
    expect(result).toMatchObject({
      kind: "split",
      appliedKeys: ["design"],
      model: {
        design: { theme: "engineeringresumes", colors: { name: "rgb(0, 0, 255)" } },
      },
    });
  });

  it("merges locale and settings together", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    const result = mergeSplitYaml(
      model as RenderCVFormModel,
      `locale:\n  language: german\nsettings:\n  current_date: 2026-01-01\n`,
    );
    expect(result).toMatchObject({
      kind: "split",
      appliedKeys: ["locale", "settings"],
      model: {
        design: { theme: "engineeringresumes" },
        locale: { language: "german" },
        settings: { current_date: "2026-01-01" },
      },
    });
  });

  it("defaults locale language to english when omitted in non-empty locale", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    const result = mergeSplitYaml(model as RenderCVFormModel, `locale:\n  present: Current\n`);
    expect(result).toMatchObject({
      kind: "split",
      appliedKeys: ["locale"],
      model: {
        locale: { language: "english", present: "Current" },
      },
    });
  });

  it("clears locale/settings when given empty objects", () => {
    const { model } = yamlToModel(
      `${SAMPLE_YAML}locale:\n  language: french\nsettings:\n  current_date: 2025-01-01\n`,
    );
    const result = mergeSplitYaml(model as RenderCVFormModel, `locale: {}\nsettings: {}\n`);
    expect(result).toMatchObject({
      kind: "split",
      appliedKeys: ["locale", "settings"],
    });
    expect(result).not.toHaveProperty("model.locale");
    expect(result).not.toHaveProperty("model.settings");
  });

  it("returns error for unsupported top-level keys", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    const result = mergeSplitYaml(model as RenderCVFormModel, `design:\n  theme: sb2nov\nfoo: 1\n`);
    expect(result).toMatchObject({
      kind: "error",
      error: expect.stringContaining("foo"),
    });
  });

  it("returns error for non-object section values", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    const result = mergeSplitYaml(model as RenderCVFormModel, `design: invalid\n`);
    expect(result).toMatchObject({
      kind: "error",
      error: expect.stringContaining("'design' section must be an object"),
    });
  });

  it("returns error for empty object or non-object YAML", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    expect(mergeSplitYaml(model as RenderCVFormModel, "{}").kind).toBe("error");
    expect(mergeSplitYaml(model as RenderCVFormModel, "- item").kind).toBe("error");
    expect(mergeSplitYaml(model as RenderCVFormModel, "").kind).toBe("error");
  });

  it("returns error for invalid YAML syntax", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    const result = mergeSplitYaml(model as RenderCVFormModel, "design:\n  theme: [unclosed");
    expect(result).toMatchObject({
      kind: "error",
      error: expect.stringContaining("YAML syntax error"),
    });
  });
});

describe("yamlToModel validation and unknown top-level keys", () => {
  it("returns clear errors for non-object cv", () => {
    for (const value of ["null", "[]", '"str"', "123"]) {
      const res = yamlToModel(`cv: ${value}\ndesign:\n  theme: classic\n`);
      expect(res.model).toBeNull();
      expect(res.error).toBe("'cv' section must be an object.");
    }
  });

  it("returns clear errors for non-object design, locale, and settings", () => {
    for (const key of ["design", "locale", "settings"] as const) {
      for (const value of ["null", "[]", '"str"', "42"]) {
        const res = yamlToModel(`cv:\n  name: Jane\n${key}: ${value}\n`);
        expect(res.model).toBeNull();
        expect(res.error).toBe(`'${key}' section must be an object.`);
      }
    }
  });

  it("round-trips unknown top-level keys such as $schema and custom keys", () => {
    const input = `$schema: https://rendercv.com/schema.json
custom_meta:
  author: Jane
cv:
  name: Jane Doe
design:
  theme: classic
`;
    const parsed = yamlToModel(input);
    expect(parsed.error).toBeNull();
    expect(parsed.model?.$schema).toBe("https://rendercv.com/schema.json");
    expect(parsed.model?.custom_meta).toEqual({ author: "Jane" });

    const serialized = modelToYaml(parsed.model as RenderCVFormModel);
    expect(serialized).toContain("$schema: https://rendercv.com/schema.json");
    expect(serialized).toContain("custom_meta:");
    expect(serialized).toContain("author: Jane");

    const reparsed = yamlToModel(serialized);
    expect(reparsed.error).toBeNull();
    expect(reparsed.model?.$schema).toBe("https://rendercv.com/schema.json");
    expect(reparsed.model?.custom_meta).toEqual({ author: "Jane" });
  });
});

describe("updateModelFromTabYaml validation", () => {
  it("returns clear errors for non-object section values", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    const base = model as RenderCVFormModel;

    const cases = [
      { tab: "CV", key: "cv", expected: "CV section must be an object." },
      { tab: "Design", key: "design", expected: "Design section must be an object." },
      { tab: "Locale", key: "locale", expected: "Locale section must be an object." },
      { tab: "Settings", key: "settings", expected: "Settings section must be an object." },
    ] as const;

    for (const { tab, key, expected } of cases) {
      for (const value of ["null", "[]", '"str"', "123"]) {
        const res = updateModelFromTabYaml(base, tab, `${key}: ${value}\n`);
        expect(res.model).toBeNull();
        expect(res.error).toBe(expected);
      }
    }
  });

  it("clears locale and settings when given empty objects", () => {
    const { model } = yamlToModel(
      `${SAMPLE_YAML}locale:\n  language: french\nsettings:\n  current_date: 2025-01-01\n`,
    );
    const base = model as RenderCVFormModel;

    const localeRes = updateModelFromTabYaml(base, "Locale", "locale: {}\n");
    expect(localeRes.error).toBeNull();
    expect(localeRes.model).not.toHaveProperty("locale");

    const settingsRes = updateModelFromTabYaml(base, "Settings", "settings: {}\n");
    expect(settingsRes.error).toBeNull();
    expect(settingsRes.model).not.toHaveProperty("settings");
  });

  it("normalizes null or wrong-typed required fields without letting spreads overwrite defaults", () => {
    const nullYaml = `cv:
  name: null
  headline: null
  location: null
  social_networks: null
  sections: null
design:
  theme: null
locale:
  language: null
`;
    const { model, error } = yamlToModel(nullYaml);
    expect(error).toBeNull();
    expect(model?.cv.name).toBe("");
    expect(model?.cv.headline).toBe("");
    expect(model?.cv.location).toBe("");
    expect(model?.cv.social_networks).toEqual([]);
    expect(model?.cv.sections).toEqual({});
    expect(model?.design.theme).toBe("classic");
    expect(model?.locale?.language).toBe("english");

    const base = model as RenderCVFormModel;
    const designTab = updateModelFromTabYaml(base, "Design", "design:\n  theme: null\n");
    expect(designTab.error).toBeNull();
    expect(designTab.model?.design.theme).toBe("classic");

    const cvTab = updateModelFromTabYaml(base, "CV", "cv:\n  name: null\n  sections: null\n");
    expect(cvTab.error).toBeNull();
    expect(cvTab.model?.cv.name).toBe("");
    expect(cvTab.model?.cv.sections).toEqual({});
    expect(cvTab.model?.cv.social_networks).toEqual([]);

    const out = modelToYaml({ ...base, locale: { language: null } });
    expect(out).toContain("language: english");
  });
});

describe("yamlAdapter properties", () => {
  const safeWord = (rng: { string: (n: number, a: string) => string }) =>
    rng.string(10, "abcdefghijklmnopqrstuvwxyz0123456789") || "x";

  it("modelToYaml -> yamlToModel round-trips valid models idempotently", () => {
    const themes = ["classic", "moderncv", "sb2nov", "engineeringresumes", "ink"];
    const langs = ["english", "german", "french", "spanish"];

    forAll(
      60,
      (rng) => {
        const emailCount = rng.int(0, 3);
        const emails = Array.from({ length: emailCount }, (_, i) => `u${i}@example.com`);
        const model: RenderCVFormModel = {
          cv: {
            name: safeWord(rng),
            headline: rng.bool() ? safeWord(rng) : "",
            location: rng.bool() ? safeWord(rng) : "",
            ...(emailCount === 1 ? { email: emails[0] } : {}),
            ...(emailCount > 1 ? { email: emails } : {}),
            social_networks: rng.array(
              () => ({ network: "GitHub", username: safeWord(rng) }),
              0,
              2,
            ),
            sections: {},
          },
          design: { theme: rng.pick(themes) },
          ...(rng.bool() ? { locale: { language: rng.pick(langs) } } : {}),
          ...(rng.bool() ? { settings: { current_date: "2026-06-01" } } : {}),
        };
        return model;
      },
      (input) => {
        const yaml1 = modelToYaml(input);
        const parsed1 = yamlToModel(yaml1);
        expect(parsed1.error).toBeNull();
        expect(parsed1.model).not.toBeNull();
        const yaml2 = modelToYaml(parsed1.model as RenderCVFormModel);
        expect(yaml2).toBe(yaml1);
      },
    );
  });

  it("always normalizes corrupt required fields and filters non-object social/custom arrays", () => {
    const garbage = [null, 42, true, "str", []];
    forAll(
      80,
      (rng) => ({
        name: rng.bool() ? rng.pick(garbage) : "Jane",
        headline: rng.pick(garbage),
        location: rng.pick(garbage),
        theme: rng.pick([null, "", "   ", 123, "moderncv"]),
        socialItem: rng.pick([...garbage, { network: "GitHub", username: "ada" }]),
        customItem: rng.pick([...garbage, { placeholder: "Blog", url: "https://a.dev" }]),
        language: rng.pick([null, "", "   ", 99, "french"]),
      }),
      ({ name, headline, location, theme, socialItem, customItem, language }) => {
        const yamlStr = modelToYaml({
          cv: {
            name: name as string,
            headline: headline as string,
            location: location as string,
            social_networks: [socialItem as never],
            custom_connections: [customItem as never],
            sections: null as never,
          },
          design: { theme: theme as string },
          locale: { language },
        });
        const { model, error } = yamlToModel(yamlStr);
        expect(error).toBeNull();
        expect(typeof model?.cv.name).toBe("string");
        expect(typeof model?.cv.headline).toBe("string");
        expect(typeof model?.cv.location).toBe("string");
        expect(Array.isArray(model?.cv.social_networks)).toBe(true);
        for (const s of model?.cv.social_networks ?? []) {
          expect(s && typeof s === "object" && !Array.isArray(s)).toBe(true);
        }
        const customConnections = Array.isArray(model?.cv.custom_connections)
          ? model.cv.custom_connections
          : [];
        expect(
          customConnections.every((c) => c && typeof c === "object" && !Array.isArray(c)),
        ).toBe(true);
        expect(typeof model?.design.theme).toBe("string");
        expect(model?.design.theme.trim().length).toBeGreaterThan(0);
        expect(typeof model?.locale?.language).toBe("string");
        expect(String(model?.locale?.language).trim().length).toBeGreaterThan(0);
      },
    );
  });

  it("mergeSplitYaml preserves cv untouched when merging design/locale/settings slices", () => {
    const { model } = yamlToModel(SAMPLE_YAML);
    const base = model as RenderCVFormModel;
    const themes = ["classic", "moderncv", "sb2nov"];
    forAll(
      40,
      (rng) => ({
        theme: rng.pick(themes),
        includeLocale: rng.bool(),
        includeSettings: rng.bool(),
      }),
      ({ theme, includeLocale, includeSettings }) => {
        let slice = `design:\n  theme: ${theme}\n`;
        if (includeLocale) slice += `locale:\n  language: german\n`;
        if (includeSettings) slice += `settings:\n  current_date: 2026-01-01\n`;
        const res = mergeSplitYaml(base, slice);
        expect(res.kind).toBe("split");
        expect(res.kind === "split" ? res.model.cv : null).toEqual(base.cv);
        expect(res.kind === "split" ? res.model.design.theme : null).toBe(theme);
      },
    );
  });
});
