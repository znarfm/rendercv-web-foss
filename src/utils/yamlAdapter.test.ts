// @ts-ignore
import { describe, it, expect } from "bun:test";
import {
  yamlToModel,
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
