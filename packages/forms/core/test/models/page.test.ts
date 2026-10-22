import { describe, expect, it } from "vitest";

import { createTestForm } from "../fixtures/citation-form";

describe("PageModel", () => {
    /** A form whose pages say what they hold, such as a citation's charge, overrides it. */
    it("says nothing of what it holds by default", async () => {
        expect((await createTestForm()).getPages()[0].getSummary()).toBeUndefined();
    });
});
