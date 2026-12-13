import { StrictMode, version as reactVersion } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/newsreader/wght.css";
import "@fontsource-variable/newsreader/wght-italic.css";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource/hind-siliguri/bengali-400.css";
import "@fontsource/hind-siliguri/bengali-500.css";
import "@fontsource/hind-siliguri/bengali-700.css";
import "@fontsource-variable/anek-bangla/wght.css";
import "@/styles/globals.css";
import { App } from "@/App";
import { preloadPageForPath } from "@/lib/pageRegistry";

const container = document.getElementById("root");

if (!container) {
  throw new Error("The application root element was not found.");
}

const application = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

async function boot() {
  try {
    await preloadPageForPath(window.location.pathname);
  } catch (error) {
    console.error("Initial page preload failed", error);
  }

  if (container?.hasChildNodes()) {
    hydrateRoot(container, application, {
      onRecoverableError(error, errorInfo) {
        console.error("HYDRATION_RECOVERABLE", error, errorInfo.componentStack);
      },
    });
  } else if (container) {
    createRoot(container).render(application);
  }
}

declare global {
  interface Window {
    quicklink?: { listen(options?: { limit?: number; ignores?: RegExp[] }): void };
  }
}

Object.assign(window, { React: { version: reactVersion }, __vite_is_modern_browser: true });

window.addEventListener("load", () => {
  window.quicklink?.listen({ limit: 4, ignores: [/\/api\//, /\.[a-z0-9]+$/i, /#/] });
});

// Module scripts run after the HTML is parsed, so hydrate straight away.
// Waiting for window "load" kept buttons (like the mobile menu) unresponsive
// until every image had downloaded, which takes seconds on mobile data.
void boot();
