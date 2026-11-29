import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Unmount rendered components between tests (no-op in the node environment).
afterEach(() => {
  cleanup();
});
