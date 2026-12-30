import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue2";

export default defineConfig({
  // GitHub Pages serves the site from /<repository name>/, not from the domain root
  base: "/toa-crawler/",
  plugins: [vue()],
  css: {
    preprocessorOptions: {
      // Bulma 0.9 / Buefy 0.9 SCSS predates Dart Sass's newer rules
      scss: { quietDeps: true, silenceDeprecations: ["legacy-js-api", "import"] },
    },
  },
});
