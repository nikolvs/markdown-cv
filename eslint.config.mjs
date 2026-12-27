import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import tailwind from "eslint-plugin-tailwindcss";

// Enforces kebab-case source filenames (docs/development.md).
const kebabCaseFilename = {
  meta: {
    type: "problem",
    docs: { description: "Require kebab-case source filenames" },
  },
  create(context) {
    const name = context.filename.split("/").pop();

    if (/[A-Z]/.test(name)) {
      const suggestion = name
        .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
        .toLowerCase();

      context.report({
        loc: { line: 0, column: 0 },
        message: `Filename must be kebab-case: rename "${name}" to "${suggestion}".`,
      });
    }

    return {};
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { tailwindcss: tailwind },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    settings: { tailwindcss: { cssConfigPath: "./app/globals.css" } },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/await-thenable": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "tailwindcss/no-unnecessary-arbitrary-value": "error",
      "tailwindcss/enforces-canonical-classname": "error",
    },
  },
  {
    files: ["**/*.{ts,tsx,mjs,mts}"],
    plugins: { local: { rules: { "kebab-case-filename": kebabCaseFilename } } },
    rules: {
      "local/kebab-case-filename": "error",
      curly: ["error", "all"],
      // Blank lines around declarations, blocks, returns and control flow (docs/development.md).
      "padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "*", next: "return" },
        {
          blankLine: "always",
          prev: "*",
          next: ["if", "for", "while", "switch", "try"],
        },
        { blankLine: "always", prev: "block-like", next: "*" },
        {
          blankLine: "always",
          prev: ["const", "let", "var"],
          next: "*",
        },
        {
          blankLine: "any",
          prev: ["const", "let", "var"],
          next: ["const", "let", "var"],
        },
        // Statements spanning more than one line get air on both sides.
        { blankLine: "always", prev: "*", next: "multiline-expression" },
        { blankLine: "always", prev: "multiline-expression", next: "*" },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
