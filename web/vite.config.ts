import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

// This app is the "default" theme: it builds into ../themes/default, next to
// its theme.json (kept, so the folder isn't emptied; see the build script).
// The host page loads it from there, so assets use relative paths.
export default defineConfig({
  base: "./",
  plugins: [vue(), tailwindcss()],
  build: {
    outDir: "../themes/default",
    emptyOutDir: false,
  },
});
