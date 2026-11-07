import { describe, expect, it } from "vitest";

import { GAUTC } from "../src/form-package";
import { GAUTCModule } from "../src/module";

describe("GAUTC", () => {
    it("loads the form's module", async () => {
        expect(await GAUTC.load()).toBe(GAUTCModule);
    });
});
