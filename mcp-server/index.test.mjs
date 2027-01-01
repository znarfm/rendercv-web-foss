import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { createMcpHandler } from "./index.mjs";

const tempDirs = [];

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

async function makeHandler() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "rendercv-mcp-test-"));
  tempDirs.push(dir);
  return { dir, handle: createMcpHandler(dir) };
}

describe("local stdio MCP server", () => {
  it("handles initialize, ping, tools/list, and prompts/list", async () => {
    const { handle } = await makeHandler();

    const init = await handle({ jsonrpc: "2.0", id: 1, method: "initialize" });
    expect(init?.result.serverInfo.name).toBe("rendercv-local-mcp");

    const ping = await handle({ jsonrpc: "2.0", id: 2, method: "ping" });
    expect(ping?.result).toEqual({});

    const tools = await handle({ jsonrpc: "2.0", id: 3, method: "tools/list" });
    expect(tools?.result.tools.map((t) => t.name)).toContain("update_resume");

    const prompts = await handle({ jsonrpc: "2.0", id: 4, method: "prompts/list" });
    expect(prompts?.result.prompts[0].name).toBe("critique_resume");
  });

  it("creates, lists, gets, updates, validates, critiques, and deletes resumes", async () => {
    const { handle } = await makeHandler();

    const created = await handle({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "create_resume",
        arguments: { filename: "ada.yaml", yaml: "cv:\n  name: Ada\n" },
      },
    });
    expect(created?.result.isError).toBeUndefined();

    const list = await handle({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "list_resumes", arguments: {} },
    });
    expect(JSON.parse(list?.result.content[0].text).resumes).toHaveLength(1);

    const updated = await handle({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "update_resume",
        arguments: { filename: "ada.yaml", yaml: "cv:\n  name: Ada Lovelace\n" },
      },
    });
    expect(updated?.result.isError).toBeUndefined();

    const got = await handle({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "get_resume", arguments: { filename: "ada.yaml" } },
    });
    expect(JSON.parse(got?.result.content[0].text).yaml).toContain("Ada Lovelace");

    const validated = await handle({
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: { name: "validate_resume", arguments: { filename: "ada.yaml" } },
    });
    expect(JSON.parse(validated?.result.content[0].text).basicChecksPassed).toBe(true);

    const prompt = await handle({
      jsonrpc: "2.0",
      id: 6,
      method: "prompts/get",
      params: {
        name: "critique_resume",
        arguments: { filename: "ada.yaml", target_role: "Staff" },
      },
    });
    expect(prompt?.result.messages[0].content.text).toContain("Target role: Staff");

    const deleted = await handle({
      jsonrpc: "2.0",
      id: 7,
      method: "tools/call",
      params: { name: "delete_resume", arguments: { filename: "ada.yaml" } },
    });
    expect(JSON.parse(deleted?.result.content[0].text).deleted).toBe("ada.yaml");
  });

  it("blocks path traversal filenames", async () => {
    const { handle } = await makeHandler();
    const res = await handle({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "get_resume", arguments: { filename: "../secret.yaml" } },
    });
    expect(res?.result.isError).toBe(true);
    expect(res?.result.content[0].text).toContain("Invalid filename");
  });
});
