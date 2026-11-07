import { describe, expect, it } from "vitest";

import { DemoCrash } from "../src/form-package";
import { DemoCrashModule } from "../src/module";

describe("DemoCrash", () => {
    it("loads the form's module", async () => {
        expect(await DemoCrash.load()).toBe(DemoCrashModule);
    });
});
