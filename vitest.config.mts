import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": resolve(import.meta.dirname, "./src") },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/configuracion.ts"],
    // Las pruebas de integración comparten una base de datos: sin aislamiento
    // por archivo, los truncados de una suite pisarían a otra.
    fileParallelism: false,
  },
});
