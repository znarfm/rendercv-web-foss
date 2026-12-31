import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "@/app/App.tsx";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { applyInitialTheme } from "@/hooks/useTheme";

applyInitialTheme();

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js").catch(() => {
      // Non-fatal: app still works without offline caching.
    });
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary fallbackTitle="RenderCV Web hit an unexpected error">
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
