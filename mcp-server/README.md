# RenderCV Local MCP Server

Zero-dependency stdio MCP server for reading, creating, editing, deleting, and validating RenderCV `.yaml` resumes synced to a local folder.

## Usage

1. In RenderCV Web (Chrome/Edge), click **Sync local folder** in the sidebar and choose a folder (e.g. `~/Documents/resumes`).
2. Point your MCP client at that folder:

```json
{
  "mcpServers": {
    "rendercv-local": {
      "command": "node",
      "args": ["/absolute/path/to/rendercv-web-foss/mcp-server/index.mjs", "/path/to/resumes"]
    }
  }
}
```

3. After an agent edits or creates `.yaml` files, click the sync icon next to the connected folder in RenderCV Web to pull changes into the browser editor and preview.

## Tools

- `list_resumes` — list `.yaml`/`.yml` files in the folder
- `get_resume` — read full YAML for a filename
- `create_resume` — create a new `.yaml` file (fails if it exists)
- `update_resume` — overwrite an existing `.yaml` file
- `delete_resume` — delete a `.yaml` file
- `validate_resume` — run basic structural checks plus `rendercv render` if the `rendercv` CLI is installed

## Prompts

- `critique_resume` — load a resume YAML and generate a structured critique prompt (optional `target_role`)
