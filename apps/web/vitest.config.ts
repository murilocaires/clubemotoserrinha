import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // O pacote só existe para quebrar o build do cliente; fora do Next ele sempre lança.
      "server-only": path("./node_modules/server-only/empty.js"),
    },
  },
});
