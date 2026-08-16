import eslint from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "node_modules/**",
      "playwright-report/**",
      "test-results/**",
      "storageState/**",
      "artifacts/**",
      "**/dist/**",
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Plain JS/ESM files (e.g. the AWS Lambda handler) run on Node — give them
    // Node + Web globals so no-undef doesn't flag process/console/fetch.
    files: ["**/*.{js,mjs,cjs}"],
    languageOptions: {
      globals: {
        process: "readonly",
        console: "readonly",
        fetch: "readonly",
        URL: "readonly",
        Buffer: "readonly",
        module: "readonly",
        require: "readonly",
        exports: "writable",
        __dirname: "readonly",
        __filename: "readonly",
      },
    },
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any": "warn",
      "no-console": "off",
      // Playwright fixtures with no dependencies use the `async ({}, use) => {}`
      // idiom, so allow an empty object pattern as a function parameter.
      "no-empty-pattern": ["error", { allowObjectPatternsAsParameters: true }],
    },
  }
);
