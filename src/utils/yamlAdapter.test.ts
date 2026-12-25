import { describe, it, expect } from "vite-plus/test";
import {
  yamlToModel,
  modelToYaml,
  getTabYaml,
  updateModelFromTabYaml,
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
