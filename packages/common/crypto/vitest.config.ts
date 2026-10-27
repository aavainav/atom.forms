import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        name: "@common/crypto",
        // Node has Web Crypto built in, as browsers do
        environment: "node",
        // pinned, since the default glob would also scan `dist`
        include: ["test/**/*.test.ts"],
        // one environment per worker rather than per file, as in the forms packages; each file keeps a context of its own
        pool: "vmThreads",
        // a spy one test puts in place is taken out before the next
        restoreMocks: true,
        // as is a global one test stubs
        unstubGlobals: true
    }
});
