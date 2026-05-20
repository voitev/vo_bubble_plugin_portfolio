import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Preview build config — produces a deployable Vercel app from src/main.tsx.
 *
 * Key differences from vite.config.ts (the IIFE library build):
 *   - Standard app build, NOT a library build
 *   - React is bundled (not external) so no CDN <script> tags are needed
 *   - Output goes to dist-preview/ to avoid conflicting with the plugin bundle
 */
export default defineConfig({
  plugins: [react()],
  define: {
    "process.env": {},
  },
  build: {
    outDir: "dist-preview",
    emptyOutDir: true,
  },
});
