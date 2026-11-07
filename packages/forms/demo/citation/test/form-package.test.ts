import { describe, expect, it } from "vitest";

import { DemoCitation } from "../src/form-package";
import { DemoCitationModule } from "../src/module";

describe("DemoCitation", () => {
    it("loads the form's module", async () => {
        expect(await DemoCitation.load()).toBe(DemoCitationModule);
    });
});
