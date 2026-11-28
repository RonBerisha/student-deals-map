import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

/*
 * Vite 7 (esbuild + rollup) is pinned instead of Vite 8 (rolldown) because Windows Smart App
 * Control blocks the unsigned rolldown/rollup native binaries on the owner's machine; rollup is
 * overridden with its official WASM build in package.json. See docs/decisions.md ADR-015.
 */
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  // esbuild compiles TSX with the automatic runtime, matching tsconfig "jsx": "react-jsx".
  esbuild: { jsx: "automatic" },
  test: {
    // Logic tests run in Node; component tests opt into jsdom with a
    // `@vitest-environment jsdom` docblock.
    environment: "node",
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
    restoreMocks: true,
  },
});
