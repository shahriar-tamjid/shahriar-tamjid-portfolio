import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Vite configuration for the React portfolio.
// - React plugin enables Fast Refresh and JSX transform.
// - Tailwind v4 is integrated via the official Vite plugin.
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
