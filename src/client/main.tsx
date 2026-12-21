import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/globals.css";
import { prefetchBootstrap } from "@/lib/queryClient";

/**
 * main.tsx
 * --------------------------------------------------
 * This is the first file React runs.
 * It finds the <div id="root"> in index.html
 * and renders the whole app inside it.
 */
const rootElement = document.getElementById("root");

// Safety check: make sure the root element exists.
if (!rootElement) {
  throw new Error("Root element (#root) was not found in index.html.");
}

// Kick off the content request before React mounts so the first paint is fast.
// The admin CMS does not use public content, so skip the request there.
if (!window.location.pathname.startsWith("/admin")) {
  void prefetchBootstrap();
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
