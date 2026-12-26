import { defineConfig } from "vitest/config";

// Tests de las funciones que traducen datos (lib/vehicle). Se corren con npm test.
export default defineConfig({
  test: { include: ["lib/**/*.test.ts"] },
});
