import { describe, expect, it } from "vitest";

import { DemoWarning } from "../src/form-package";
import { DemoWarningModule } from "../src/module";

describe("DemoWarning", () => {
    it("loads the form's module", async () => {
        expect(await DemoWarning.load()).toBe(DemoWarningModule);
    });
});
