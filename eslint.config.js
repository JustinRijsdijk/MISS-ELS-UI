import {
  defineConfigWithVueTs,
  vueTsConfigs,
} from "@vue/eslint-config-typescript";
import prettier from "eslint-config-prettier";
import pluginVue from "eslint-plugin-vue";

// Vue + TypeScript recommended rules for the SDK and the default theme;
// formatting is left to Prettier
export default defineConfigWithVueTs(
  {
    ignores: [
      "**/node_modules",
      "**/dist",
      "html",
      "themes",
      "web/playwright-report",
      "web/test-results",
    ],
  },
  pluginVue.configs["flat/recommended"],
  vueTsConfigs.recommended,
  prettier,
);
