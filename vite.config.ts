import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { fileURLToPath, URL } from "node:url";

// Vite configuration for the portfolio.
// - React plugin enables Fast Refresh and the JSX transform.
// - Tailwind v4 is integrated via the official Vite plugin.
// - The Cloudflare plugin runs the Hono Worker and the React app together
//   (with local D1 simulation) in dev and preview, and builds the Worker.
export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src/client", import.meta.url)),
      "@shared": fileURLToPath(new URL("./src/shared", import.meta.url)),
    },
  },
});
