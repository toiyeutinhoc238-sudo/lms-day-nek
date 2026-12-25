import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import { reactRefresh } from "eslint-plugin-react-refresh";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import globals from "globals";

export default defineConfig([
    globalIgnores(["dist"]),
    js.configs.recommended,
    reactHooks.configs.flat.recommended,
    reactRefresh.configs.vite(),
    {
        files: ["**/*.{js,jsx}"],
        languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            globals: globals.browser,
            parserOptions: { ecmaFeatures: { jsx: true } },
        },
        plugins: { "simple-import-sort": simpleImportSort },
        rules: { "simple-import-sort/imports": "error" },
    },
    { files: ["*.config.js"], languageOptions: { globals: globals.node } },
    // Loaded by a plain <script> tag.
    { files: ["public/**/*.js"], languageOptions: { sourceType: "script" } },
]);
