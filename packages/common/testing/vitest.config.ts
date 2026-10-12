import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        name: "@common/testing",
        environment: "jsdom",
        // pinned, since the default glob would also scan `dist`
        include: ["test/**/*.test.ts"],
        // one environment per worker rather than per file, as in the forms packages; each file keeps a context of its own
        pool: "vmThreads",
        // its own setup, as every package using it runs
        setupFiles: [fileURLToPath(new URL("src/setup.ts", import.meta.url))]
    }
});
