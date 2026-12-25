import { useEffect } from "react";
import Editor, { loader } from "@monaco-editor/react";
import * as monaco from "monaco-editor/editor/editor.api";
import editorWorker from "monaco-editor/editor/editor.worker?worker";
import "monaco-editor/languages/definitions/yaml/register";
import { configureMonacoYaml } from "monaco-yaml";
import YamlWorker from "monaco-yaml/yaml.worker?worker";
import { Spinner } from "@/components/ui/spinner";

const RENDERCV_SCHEMA_URL =
  "https://raw.githubusercontent.com/rendercv/rendercv/refs/tags/v2.8/schema.json";

let monacoConfigured = false;

function ensureMonacoYamlConfigured(): void {
  if (monacoConfigured) return;
  monacoConfigured = true;

  const globalWithMonaco = globalThis as typeof globalThis & {
    MonacoEnvironment?: {
      getWorker(workerId: string, label: string): Worker;
    };
  };

  globalWithMonaco.MonacoEnvironment = {
    getWorker(_workerId: string, label: string): Worker {
      if (label === "yaml") {
        return new YamlWorker();
      }
      return new editorWorker();
    },
  };

  loader.config({ monaco });

  configureMonacoYaml(monaco, {
    enableSchemaRequest: true,
    validate: true,
    hover: true,
    completion: true,
    schemas: [
      {
        uri: RENDERCV_SCHEMA_URL,
        fileMatch: ["*"],
      },
    ],
  });
}

interface YamlEditorProps {
  value: string;
  theme: "vs-dark" | "light";
  path: string;
  onChange: (value?: string) => void;
}

export default function YamlEditor({ value, theme, path, onChange }: YamlEditorProps) {
  useEffect(() => {
    ensureMonacoYamlConfigured();
  }, []);

  return (
    <div className="relative h-full min-h-0 w-full overflow-hidden bg-card">
      <Editor
        height="100%"
        path={path}
        defaultLanguage="yaml"
        theme={theme}
        value={value}
        onChange={onChange}
        loading={
          <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
            <Spinner />
            <span>Loading YAML editor...</span>
          </div>
        }
        options={{
          minimap: { enabled: false },
          fontSize: 13,
          wordWrap: "on",
          scrollBeyondLastLine: false,
          tabSize: 2,
        }}
      />
    </div>
  );
}
