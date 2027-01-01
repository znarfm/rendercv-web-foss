import { useEffect, useRef } from "react";
import {
  getModelContext,
  registerResumeWebMcpTools,
  type WebMcpResumeHandlers,
} from "@/features/mcp/webMcp";

export function useWebMcp(handlers: WebMcpResumeHandlers): void {
  const handlersRef = useRef<WebMcpResumeHandlers>(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    const modelContext = getModelContext();
    if (!modelContext) return;

    return registerResumeWebMcpTools(modelContext, {
      getResumes: () => handlersRef.current.getResumes(),
      getActiveResumeId: () => handlersRef.current.getActiveResumeId(),
      selectResume: (id) => handlersRef.current.selectResume(id),
      createResume: (title, yaml) => handlersRef.current.createResume(title, yaml),
      updateResume: (id, patch) => handlersRef.current.updateResume(id, patch),
      deleteResume: (id) => handlersRef.current.deleteResume(id),
    });
  }, []);
}
