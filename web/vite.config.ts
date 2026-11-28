import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

// FiveM loads the UI from the resource's html/ folder (see fxmanifest.lua),
// so assets use relative paths
export default defineConfig({
  base: "./",
  plugins: [vue(), tailwindcss()],
  build: {
    outDir: "../html",
    emptyOutDir: true,
  },
});
