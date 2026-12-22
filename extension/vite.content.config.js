
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: false,

    lib: {
      entry: "src/content/content.js",
      formats: ["iife"],
      name: "ContentScript",
      fileName: () => "content.js"
    },

    rollupOptions: {
      output: {
        inlineDynamicImports: true
      }
    }
  }
});
