import { describe, expect, it } from "vitest";

import { PublicContactOrWarning } from "../src/form-package";
import { PublicContactOrWarningModule } from "../src/module";

describe("PublicContactOrWarning", () => {
    it("loads the form's module", async () => {
        expect(await PublicContactOrWarning.load()).toBe(PublicContactOrWarningModule);
    });
});
