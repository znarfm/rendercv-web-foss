import { describe, expect, it } from "vite-plus/test";
import {
  buildResumeFilenameMap,
  mergeFolderResumes,
  type FolderYamlFile,
} from "@/features/mcp/folderSync";
import type { ResumeRecord } from "@/features/resumes/storage/cvStorage";

describe("folderSync helpers", () => {
  it("builds unique slugified filenames for colliding titles", () => {
    const resumes: ResumeRecord[] = [
      { id: "1", title: "Software Engineer", yaml: "", updatedAt: "2027-01-01T00:00:00.000Z" },
      { id: "2", title: "Software Engineer", yaml: "", updatedAt: "2027-01-01T00:00:00.000Z" },
      { id: "3", title: "Staff / Lead", yaml: "", updatedAt: "2027-01-01T00:00:00.000Z" },
    ];
    const map = buildResumeFilenameMap(resumes);
    expect(map.get("1")).toBe("software_engineer.yaml");
    expect(map.get("2")).toBe("software_engineer_2.yaml");
    expect(map.get("3")).toBe("staff___lead.yaml");
  });

  it("merges newer disk files, queues newer local files for write, and imports new files", () => {
    const local: ResumeRecord[] = [
      {
        id: "a",
        title: "Frontend",
        yaml: "cv:\n  name: Old Disk\n",
        updatedAt: "2027-01-01T00:00:00.000Z",
      },
      {
        id: "b",
        title: "Backend",
        yaml: "cv:\n  name: Newer Local\n",
        updatedAt: "2027-01-03T00:00:00.000Z",
      },
      {
        id: "c",
        title: "Local Only",
        yaml: "cv:\n  name: Local Only\n",
        updatedAt: "2027-01-01T00:00:00.000Z",
      },
    ];

    const disk: FolderYamlFile[] = [
      {
        filename: "Frontend.yaml",
        content: "cv:\n  name: Newer Disk\n",
        lastModified: Date.parse("2027-01-02T00:00:00.000Z"),
      },
      {
        filename: "Backend.yaml",
        content: "cv:\n  name: Older Disk\n",
        lastModified: Date.parse("2027-01-01T00:00:00.000Z"),
      },
      {
        filename: "New_Agent_CV.yaml",
        content: "cv:\n  name: Agent\n",
        lastModified: Date.parse("2027-01-04T00:00:00.000Z"),
      },
    ];

    const result = mergeFolderResumes(local, disk);
    expect(result.updatedCount).toBe(1);
    expect(result.addedCount).toBe(1);
    expect(result.merged).toHaveLength(4);
    expect(result.merged.find((r) => r.id === "a")?.yaml).toBe("cv:\n  name: Newer Disk\n");
    expect(result.merged.find((r) => r.id === "b")?.yaml).toBe("cv:\n  name: Newer Local\n");
    expect(result.merged.find((r) => r.title === "New Agent CV")?.yaml).toBe(
      "cv:\n  name: Agent\n",
    );
    expect(result.toWrite.map((r) => r.id)).toEqual(["b", "c"]);
  });
});
