import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import {
  buildResumeWebMcpTools,
  getModelContext,
  registerResumeWebMcpTools,
  type ModelContextLike,
  type WebMcpToolDefinition,
} from "@/features/mcp/webMcp";
import type { ResumeRecord } from "@/features/resumes/storage/cvStorage";

function makeHandlers() {
  let resumes: ResumeRecord[] = [
    { id: "cv_1", title: "Software Engineer", yaml: "cv:\n  name: Ada\n", updatedAt: "2027-01-01" },
    { id: "cv_2", title: "Staff Engineer", yaml: "cv:\n  name: Grace\n", updatedAt: "2027-01-02" },
  ];
  let activeId = "cv_1";

  return {
    getResumes: () => resumes,
    getActiveResumeId: () => activeId,
    selectResume: vi.fn<(id: string) => void>((id) => {
      activeId = id;
    }),
    createResume: vi.fn<(title?: string, yaml?: string) => ResumeRecord>((title, yaml) => {
      const created: ResumeRecord = {
        id: "cv_3",
        title: title ?? "New Resume",
        yaml: yaml ?? "cv: {}\n",
        updatedAt: "2027-01-03",
      };
      resumes = [...resumes, created];
      activeId = created.id;
      return created;
    }),
    updateResume: vi.fn<
      (id: string, patch: { title?: string; yaml?: string }) => ResumeRecord | null
    >((id, patch) => {
      const target = resumes.find((r) => r.id === id);
      if (!target) return null;
      const updated = {
        ...target,
        title: patch.title ?? target.title,
        yaml: patch.yaml ?? target.yaml,
      };
      resumes = resumes.map((r) => (r.id === id ? updated : r));
      return updated;
    }),
    deleteResume: vi.fn<(id: string) => void>((id) => {
      resumes = resumes.filter((r) => r.id !== id);
    }),
  };
}

describe("WebMCP resume tools", () => {
  it("lists resumes and marks active resume", async () => {
    const tools = buildResumeWebMcpTools(makeHandlers());
    const listTool = tools.find((t) => t.name === "list_resumes")!;
    const result = await listTool.execute({});
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.activeResumeId).toBe("cv_1");
    expect(parsed.resumes).toHaveLength(2);
    expect(parsed.resumes[0].active).toBe(true);
    expect(parsed.resumes[1].active).toBe(false);
  });

  it("gets active resume by default and errors on missing id", async () => {
    const tools = buildResumeWebMcpTools(makeHandlers());
    const getTool = tools.find((t) => t.name === "get_resume")!;
    const active = await getTool.execute({});
    expect(JSON.parse(active.content[0].text).id).toBe("cv_1");

    const missing = await getTool.execute({ id: "nope" });
    expect(missing.isError).toBe(true);
  });

  it("creates, updates, selects, and deletes resumes", async () => {
    const handlers = makeHandlers();
    const tools = buildResumeWebMcpTools(handlers);
    const byName = (name: string) => tools.find((t) => t.name === name)!;

    const created = await byName("create_resume").execute({
      title: "ML Engineer",
      yaml: "cv:\n  name: ML\n",
    });
    expect(JSON.parse(created.content[0].text).id).toBe("cv_3");
    expect(handlers.createResume).toHaveBeenCalledWith("ML Engineer", "cv:\n  name: ML\n");

    const badUpdate = await byName("update_resume").execute({});
    expect(badUpdate.isError).toBe(true);

    const updated = await byName("update_resume").execute({ id: "cv_1", title: "Senior SE" });
    expect(JSON.parse(updated.content[0].text).title).toBe("Senior SE");

    await byName("select_resume").execute({ id: "cv_2" });
    expect(handlers.selectResume).toHaveBeenCalledWith("cv_2");

    await byName("delete_resume").execute({ id: "cv_2" });
    expect(handlers.deleteResume).toHaveBeenCalledWith("cv_2");
  });

  it("registers and unregisters tools with AbortSignal", () => {
    const registered: WebMcpToolDefinition[] = [];
    const signals: Array<AbortSignal | undefined> = [];
    const unregisterTool = vi.fn<(name: string) => void>();
    const modelContext: ModelContextLike = {
      registerTool: (tool, options) => {
        registered.push(tool);
        signals.push(options?.signal);
      },
      unregisterTool,
    };

    const cleanup = registerResumeWebMcpTools(modelContext, makeHandlers());
    expect(registered).toHaveLength(6);
    expect(signals.every((s) => s && !s.aborted)).toBe(true);

    cleanup();
    expect(signals.every((s) => s?.aborted)).toBe(true);
    expect(unregisterTool).toHaveBeenCalledTimes(6);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("prefers document.modelContext and falls back to navigator.modelContext", () => {
    const docMc: ModelContextLike = { registerTool: vi.fn<() => void>() };
    const navMc: ModelContextLike = { registerTool: vi.fn<() => void>() };

    vi.stubGlobal("document", { modelContext: docMc });
    vi.stubGlobal("navigator", { modelContext: navMc });
    expect(getModelContext()).toBe(docMc);

    vi.stubGlobal("document", {});
    expect(getModelContext()).toBe(navMc);

    vi.stubGlobal("navigator", {});
    expect(getModelContext()).toBeNull();
  });

  it("never emits additionalProperties anywhere in tool schemas (Gemini/BYOM invariant)", () => {
    const visit = (node: unknown, path: string) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) {
        node.forEach((item, idx) => visit(item, `${path}[${idx}]`));
        return;
      }
      const obj = node as Record<string, unknown>;
      expect(Object.hasOwn(obj, "additionalProperties"), `found at ${path}`).toBe(false);
      const props =
        Array.isArray(obj.required) && obj.properties && typeof obj.properties === "object"
          ? (obj.properties as Record<string, unknown>)
          : null;
      const missingRequired = props
        ? (obj.required as unknown[]).filter((req) => !Object.hasOwn(props, String(req)))
        : [];
      expect(missingRequired, `missing required keys at ${path}`).toEqual([]);
      for (const [key, value] of Object.entries(obj)) {
        visit(value, `${path}.${key}`);
      }
    };

    const tools = buildResumeWebMcpTools(makeHandlers());
    for (const tool of tools) {
      visit(tool.inputSchema, tool.name);
    }
  });
});
