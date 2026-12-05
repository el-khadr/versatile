import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
    resolve: { alias: { "@": path.resolve(import.meta.dirname) } },
    test: {
        environment: "node",
        include: ["modules/**/*.test.ts", "lib/**/*.test.ts"],
        // Every database test starts an embedded Postgres and runs the migrations: generous limits and a few workers at a time
        // keep slow machines (antivirus scanning, network drives) from timing out.
        testTimeout: 120000,
        hookTimeout: 240000,
        maxWorkers: 4,
    },
});
