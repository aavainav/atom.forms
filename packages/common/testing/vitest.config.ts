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
        // a spy one test puts in place is taken out before the next
        restoreMocks: true,
        // its own setup, as every package using it runs
        setupFiles: [fileURLToPath(new URL("src/setup.ts", import.meta.url))],
        // as is a global one test stubs
        unstubGlobals: true
    }
});
