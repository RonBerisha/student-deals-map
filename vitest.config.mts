import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Vite 7 + rollup WASM build: Windows Smart App Control blocks the unsigned
// native rollup/rolldown binaries on the owner's PC (ADR-015).
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  // React 19 automatic JSX runtime without @vitejs/plugin-react.
  esbuild: { jsx: "automatic" },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
    restoreMocks: true,
  },
});
