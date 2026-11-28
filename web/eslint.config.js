import {
  defineConfigWithVueTs,
  vueTsConfigs,
} from "@vue/eslint-config-typescript";
import prettier from "eslint-config-prettier";
import pluginVue from "eslint-plugin-vue";

// Vue + TypeScript recommended rules; formatting is left to Prettier
export default defineConfigWithVueTs(
  { ignores: ["playwright-report", "test-results", "node_modules"] },
  pluginVue.configs["flat/recommended"],
  vueTsConfigs.recommended,
  prettier,
);
