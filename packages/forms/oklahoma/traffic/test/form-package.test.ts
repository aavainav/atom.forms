import { describe, expect, it } from "vitest";

import { OKTraffic } from "../src/form-package";
import { OKTrafficModule } from "../src/module";

describe("OKTraffic", () => {
    it("loads the form's module", async () => {
        expect(await OKTraffic.load()).toBe(OKTrafficModule);
    });
});
