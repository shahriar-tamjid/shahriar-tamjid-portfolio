import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/globals.css";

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

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
