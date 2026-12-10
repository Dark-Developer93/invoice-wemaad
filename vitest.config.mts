import { defineConfig } from "vitest/config";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  // Vitest 4 / Vite 8 uses oxc for transform; esbuild.jsx is ignored.
  // Runtime must be automatic so TSX deps like InvoicePDF parse under Vitest.
  oxc: {
    jsx: { runtime: "automatic" },
  },
  test: {
    environment: "node",
    globals: true,
    // e2e/ holds Playwright specs (a different `test` global entirely) —
    // keep them out of Vitest's discovery.
    exclude: ["**/node_modules/**", "**/e2e/**"],
  },
  resolve: {
    alias: {
      "@": resolve(root, "."),
    },
  },
});
