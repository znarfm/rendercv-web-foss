import type { ResumeRecord } from "@/features/resumes/storage/cvStorage";

export interface WebMcpToolContent {
  type: "text";
  text: string;
}

export interface WebMcpToolResult {
  content: WebMcpToolContent[];
  isError?: boolean;
}

export interface WebMcpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: {
    readOnlyHint?: boolean;
    destructiveHint?: boolean;
  };
  execute: (input: Record<string, unknown>) => WebMcpToolResult | Promise<WebMcpToolResult>;
}

export interface ModelContextLike {
  registerTool: (
    tool: WebMcpToolDefinition,
    options?: { signal?: AbortSignal },
  ) => void | Promise<void>;
  unregisterTool?: (name: string) => void | Promise<void>;
}

export interface WebMcpResumeHandlers {
  getResumes: () => ResumeRecord[];
  getActiveResumeId: () => string;
  selectResume: (id: string) => void;
  createResume: (title?: string, yaml?: string) => ResumeRecord;
  updateResume: (id: string, patch: { title?: string; yaml?: string }) => ResumeRecord | null;
  deleteResume: (id: string) => void;
}

function jsonResult(payload: unknown): WebMcpToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
  };
}

function errorResult(message: string): WebMcpToolResult {
  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}

function asModelContext(candidate: unknown): ModelContextLike | null {
  if (!candidate || typeof candidate !== "object") return null;
  const mc = candidate as Partial<ModelContextLike>;
  if (typeof mc.registerTool !== "function") return null;
  return mc as ModelContextLike;
}

export function getModelContext(): ModelContextLike | null {
  if (typeof document !== "undefined") {
    const docContext = asModelContext(
      (document as Document & { modelContext?: unknown }).modelContext,
    );
    if (docContext) return docContext;
  }
  if (typeof navigator !== "undefined") {
    return asModelContext((navigator as Navigator & { modelContext?: unknown }).modelContext);
  }
  return null;
}

export function isWebMcpSupported(): boolean {
  return getModelContext() !== null;
}

export function buildResumeWebMcpTools(handlers: WebMcpResumeHandlers): WebMcpToolDefinition[] {
  return [
    {
      name: "list_resumes",
      description:
        "List all resumes saved in the current RenderCV Web browser session (id, title, updatedAt, active).",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: () => {
        const activeId = handlers.getActiveResumeId();
        const items = handlers.getResumes().map((r) => ({
          id: r.id,
          title: r.title,
          updatedAt: r.updatedAt,
          active: r.id === activeId,
        }));
        return jsonResult({ activeResumeId: activeId, resumes: items });
      },
    },
    {
      name: "get_resume",
      description:
        "Get a resume's full RenderCV YAML and metadata by id. Omit id to read the currently active resume.",
      inputSchema: {
        type: "object",
        properties: {
          id: {
            type: "string",
            description: "Resume id from list_resumes. Defaults to the active resume.",
          },
        },
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: (input) => {
        const resumes = handlers.getResumes();
        const targetId =
          typeof input.id === "string" && input.id.length > 0
            ? input.id
            : handlers.getActiveResumeId();
        const found = resumes.find((r) => r.id === targetId);
        if (!found) {
          return errorResult(`Resume not found: ${targetId}`);
        }
        return jsonResult(found);
      },
    },
    {
      name: "create_resume",
      description: "Create a new resume in RenderCV Web and switch to it.",
      inputSchema: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "Display title for the new resume.",
          },
          yaml: {
            type: "string",
            description: "Optional initial RenderCV YAML content.",
          },
        },
        additionalProperties: false,
      },
      execute: (input) => {
        const title = typeof input.title === "string" ? input.title : undefined;
        const yaml = typeof input.yaml === "string" ? input.yaml : undefined;
        const created = handlers.createResume(title, yaml);
        return jsonResult({
          id: created.id,
          title: created.title,
          updatedAt: created.updatedAt,
        });
      },
    },
    {
      name: "update_resume",
      description:
        "Update a resume's title and/or RenderCV YAML content. Omit id to update the active resume.",
      inputSchema: {
        type: "object",
        properties: {
          id: {
            type: "string",
            description: "Resume id to update. Defaults to the active resume.",
          },
          title: {
            type: "string",
            description: "Optional new title for the resume.",
          },
          yaml: {
            type: "string",
            description: "Optional replacement RenderCV YAML content.",
          },
        },
        additionalProperties: false,
      },
      execute: (input) => {
        const targetId =
          typeof input.id === "string" && input.id.length > 0
            ? input.id
            : handlers.getActiveResumeId();
        const title = typeof input.title === "string" ? input.title : undefined;
        const yaml = typeof input.yaml === "string" ? input.yaml : undefined;
        if (title === undefined && yaml === undefined) {
          return errorResult("Provide at least one of title or yaml to update.");
        }
        const updated = handlers.updateResume(targetId, { title, yaml });
        if (!updated) {
          return errorResult(`Resume not found: ${targetId}`);
        }
        return jsonResult({
          id: updated.id,
          title: updated.title,
          updatedAt: updated.updatedAt,
        });
      },
    },
    {
      name: "select_resume",
      description: "Switch the active resume shown in the editor and preview.",
      inputSchema: {
        type: "object",
        properties: {
          id: { type: "string", description: "Resume id to activate." },
        },
        required: ["id"],
        additionalProperties: false,
      },
      execute: (input) => {
        const id = typeof input.id === "string" ? input.id : "";
        if (!id || !handlers.getResumes().some((r) => r.id === id)) {
          return errorResult(`Resume not found: ${id || "(empty)"}`);
        }
        handlers.selectResume(id);
        return jsonResult({ activeResumeId: id });
      },
    },
    {
      name: "delete_resume",
      description: "Delete a resume by id from RenderCV Web local storage.",
      inputSchema: {
        type: "object",
        properties: {
          id: { type: "string", description: "Resume id to delete." },
        },
        required: ["id"],
        additionalProperties: false,
      },
      annotations: { destructiveHint: true },
      execute: (input) => {
        const id = typeof input.id === "string" ? input.id : "";
        if (!id || !handlers.getResumes().some((r) => r.id === id)) {
          return errorResult(`Resume not found: ${id || "(empty)"}`);
        }
        handlers.deleteResume(id);
        return jsonResult({ deletedId: id });
      },
    },
  ];
}

export function registerResumeWebMcpTools(
  modelContext: ModelContextLike,
  handlers: WebMcpResumeHandlers,
): () => void {
  const controller = new AbortController();
  const tools = buildResumeWebMcpTools(handlers);
  for (const tool of tools) {
    try {
      void modelContext.registerTool(tool, { signal: controller.signal });
    } catch {
      // Ignore individual registration failures in experimental browser implementations.
    }
  }
  return () => {
    controller.abort();
    if (typeof modelContext.unregisterTool === "function") {
      for (const tool of tools) {
        try {
          void modelContext.unregisterTool(tool.name);
        } catch {
          // Ignore unregister errors on teardown.
        }
      }
    }
  };
}
