import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  define: {
    "process.env": {} // подставляем пустой объект
  },
  build: {
    minify: true,
    lib: {
      entry: "src/dropdown_search.tsx",
      name: "BubbleReactPlugin",
      fileName: () => "bundle.js",
      formats: ["iife"]
    },
    rollupOptions: {
      external: ["react", "react-dom", "react-dom/client"],
      output: {
        name: "BubbleReactPlugin",
        format: "iife",
        globals: {
          react: "React",
          "react-dom": "ReactDOM",
          "react-dom/client": "ReactDOM",
        }
      }
    }
  }
});
