#!/usr/bin/env node
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const SERVER_INFO = {
  name: "rendercv-local-mcp",
  version: "0.1.0",
};

const PROTOCOL_VERSION = "2025-03-26";

function jsonText(payload) {
  return {
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
  };
}

function errorText(message) {
  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}

function safeResolveYaml(baseDir, inputName) {
  if (typeof inputName !== "string" || inputName.trim().length === 0) {
    throw new Error("filename must be a non-empty string.");
  }
  const trimmed = inputName.trim();
  const base = path.basename(trimmed);
  if (base !== trimmed || base.includes("..") || path.isAbsolute(trimmed)) {
    throw new Error(`Invalid filename: ${inputName}`);
  }
  const filename = /\.(ya?ml)$/i.test(base) ? base : `${base}.yaml`;
  const resolvedBase = path.resolve(baseDir);
  const fullPath = path.resolve(resolvedBase, filename);
  if (!fullPath.startsWith(`${resolvedBase}${path.sep}`)) {
    throw new Error(`Path escapes resumes directory: ${inputName}`);
  }
  return { filename, fullPath };
}

function basicYamlChecks(content) {
  const issues = [];
  if (!content.trim()) {
    issues.push("File is empty.");
    return issues;
  }
  if (!/^cv\s*:/m.test(content)) {
    issues.push('Missing top-level "cv:" key expected by RenderCV.');
  }
  return issues;
}

async function runRenderCvValidation(fullPath) {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "rendercv-mcp-"));
  try {
    await execFileAsync(
      "rendercv",
      ["render", fullPath, "--output-folder-name", tmpDir, "--dont-generate-png"],
      { timeout: 30_000 },
    );
    return { cliAvailable: true, valid: true, output: "rendercv render succeeded." };
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "ENOENT") {
      return { cliAvailable: false, valid: null, output: null };
    }
    const stderr =
      err && typeof err === "object" && "stderr" in err && typeof err.stderr === "string"
        ? err.stderr
        : "";
    const stdout =
      err && typeof err === "object" && "stdout" in err && typeof err.stdout === "string"
        ? err.stdout
        : "";
    return {
      cliAvailable: true,
      valid: false,
      output: (stderr || stdout || (err instanceof Error ? err.message : String(err))).trim(),
    };
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

export const TOOLS = [
  {
    name: "list_resumes",
    description: "List all .yaml/.yml resume files in the configured local folder.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "get_resume",
    description: "Read the full YAML content of a resume file by filename.",
    inputSchema: {
      type: "object",
      properties: {
        filename: { type: "string", description: "Resume filename (e.g. my_resume.yaml)." },
      },
      required: ["filename"],
      additionalProperties: false,
    },
  },
  {
    name: "create_resume",
    description: "Create a new resume YAML file in the folder. Fails if file already exists.",
    inputSchema: {
      type: "object",
      properties: {
        filename: { type: "string", description: "Target filename (e.g. staff_engineer.yaml)." },
        yaml: { type: "string", description: "RenderCV YAML content." },
      },
      required: ["filename", "yaml"],
      additionalProperties: false,
    },
  },
  {
    name: "update_resume",
    description: "Overwrite an existing resume YAML file with updated content.",
    inputSchema: {
      type: "object",
      properties: {
        filename: { type: "string", description: "Existing resume filename." },
        yaml: { type: "string", description: "Replacement RenderCV YAML content." },
      },
      required: ["filename", "yaml"],
      additionalProperties: false,
    },
  },
  {
    name: "delete_resume",
    description: "Delete a resume YAML file from the local folder.",
    inputSchema: {
      type: "object",
      properties: {
        filename: { type: "string", description: "Resume filename to delete." },
      },
      required: ["filename"],
      additionalProperties: false,
    },
  },
  {
    name: "validate_resume",
    description:
      "Validate a resume YAML file. Runs structural checks and invokes the rendercv CLI when installed.",
    inputSchema: {
      type: "object",
      properties: {
        filename: { type: "string", description: "Resume filename to validate." },
      },
      required: ["filename"],
      additionalProperties: false,
    },
  },
];

export const PROMPTS = [
  {
    name: "critique_resume",
    description: "Load a local RenderCV resume and generate a structured critique prompt.",
    arguments: [
      { name: "filename", description: "Resume filename to critique.", required: true },
      { name: "target_role", description: "Optional target job title.", required: false },
    ],
  },
];

export function createMcpHandler(resumesDir) {
  const resolvedDir = path.resolve(resumesDir);

  async function ensureDir() {
    await fs.mkdir(resolvedDir, { recursive: true });
  }

  async function callTool(name, args = {}) {
    await ensureDir();
    switch (name) {
      case "list_resumes": {
        const entries = await fs.readdir(resolvedDir, { withFileTypes: true });
        const resumes = [];
        for (const entry of entries) {
          if (!entry.isFile() || !/\.(ya?ml)$/i.test(entry.name)) continue;
          const stats = await fs.stat(path.join(resolvedDir, entry.name));
          resumes.push({
            filename: entry.name,
            bytes: stats.size,
            updatedAt: stats.mtime.toISOString(),
          });
        }
        resumes.sort((a, b) => a.filename.localeCompare(b.filename));
        return jsonText({ directory: resolvedDir, resumes });
      }
      case "get_resume": {
        const { filename, fullPath } = safeResolveYaml(resolvedDir, args.filename);
        const yaml = await fs.readFile(fullPath, "utf8");
        const stats = await fs.stat(fullPath);
        return jsonText({ filename, updatedAt: stats.mtime.toISOString(), yaml });
      }
      case "create_resume": {
        if (typeof args.yaml !== "string") {
          return errorText("yaml must be a string.");
        }
        const { filename, fullPath } = safeResolveYaml(resolvedDir, args.filename);
        await fs.writeFile(fullPath, args.yaml, { encoding: "utf8", flag: "wx" });
        return jsonText({ created: filename });
      }
      case "update_resume": {
        if (typeof args.yaml !== "string") {
          return errorText("yaml must be a string.");
        }
        const { filename, fullPath } = safeResolveYaml(resolvedDir, args.filename);
        await fs.access(fullPath);
        await fs.writeFile(fullPath, args.yaml, "utf8");
        return jsonText({ updated: filename });
      }
      case "delete_resume": {
        const { filename, fullPath } = safeResolveYaml(resolvedDir, args.filename);
        await fs.unlink(fullPath);
        return jsonText({ deleted: filename });
      }
      case "validate_resume": {
        const { filename, fullPath } = safeResolveYaml(resolvedDir, args.filename);
        const yaml = await fs.readFile(fullPath, "utf8");
        const issues = basicYamlChecks(yaml);
        const cliResult = await runRenderCvValidation(fullPath);
        return jsonText({
          filename,
          basicChecksPassed: issues.length === 0,
          issues,
          rendercvCli: cliResult,
        });
      }
      default:
        return errorText(`Unknown tool: ${name}`);
    }
  }

  async function getPrompt(name, args = {}) {
    if (name !== "critique_resume") {
      throw new Error(`Unknown prompt: ${name}`);
    }
    const { filename, fullPath } = safeResolveYaml(resolvedDir, args.filename);
    const yaml = await fs.readFile(fullPath, "utf8");
    const roleLine =
      typeof args.target_role === "string" && args.target_role.trim()
        ? `Target role: ${args.target_role.trim()}\n`
        : "";
    return {
      description: `Critique ${filename}`,
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text:
              `${roleLine}Review this RenderCV YAML resume (${filename}). ` +
              `Identify weak bullets (missing metrics/outcomes), clarity issues, formatting or section gaps, ` +
              `and ATS risks. Provide concrete line-level edits you can apply with update_resume.\n\n` +
              `\`\`\`yaml\n${yaml}\n\`\`\``,
          },
        },
      ],
    };
  }

  return async function handleMessage(msg) {
    if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0") {
      return null;
    }
    const { id, method, params } = msg;
    const isNotification = id === undefined || id === null;

    if (method === "notifications/initialized" || isNotification) {
      return null;
    }

    try {
      switch (method) {
        case "initialize":
          return {
            jsonrpc: "2.0",
            id,
            result: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {
                tools: {},
                prompts: {},
              },
              serverInfo: SERVER_INFO,
            },
          };
        case "ping":
          return { jsonrpc: "2.0", id, result: {} };
        case "tools/list":
          return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
        case "tools/call": {
          try {
            const result = await callTool(params?.name, params?.arguments);
            return { jsonrpc: "2.0", id, result };
          } catch (err) {
            return {
              jsonrpc: "2.0",
              id,
              result: errorText(err instanceof Error ? err.message : String(err)),
            };
          }
        }
        case "prompts/list":
          return { jsonrpc: "2.0", id, result: { prompts: PROMPTS } };
        case "prompts/get": {
          const result = await getPrompt(params?.name, params?.arguments);
          return { jsonrpc: "2.0", id, result };
        }
        default:
          return {
            jsonrpc: "2.0",
            id,
            error: { code: -32601, message: `Method not found: ${method}` },
          };
      }
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32603, message: err instanceof Error ? err.message : String(err) },
      };
    }
  };
}

function startStdioServer() {
  const dirArg = process.argv[2] || process.env.RENDERCV_DIR || path.join(process.cwd(), "resumes");
  const handleMessage = createMcpHandler(dirArg);
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } })}\n`,
      );
      return;
    }
    void handleMessage(parsed).then((response) => {
      if (response) {
        process.stdout.write(`${JSON.stringify(response)}\n`);
      }
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startStdioServer();
}
