import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
    test: {
        environment: "node",
        globals: true,
        include: ["test/**/*.spec.ts"],
        testTimeout: 30000,
        hookTimeout: 30000,
        setupFiles: [],
    },
    resolve: {
        alias: {
            src: path.resolve(__dirname, "src"),
        },
    },
});
