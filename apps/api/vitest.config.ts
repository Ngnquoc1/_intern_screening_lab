import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@intern-lab/db": path.resolve(__dirname, "../../db/src/index.ts"),
      "@intern-lab/shared": path.resolve(__dirname, "../../packages/shared/src/index.ts")
    }
  },
  test: {
    environment: "node"
  }
});
