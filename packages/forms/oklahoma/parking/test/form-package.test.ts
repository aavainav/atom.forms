import { describe, expect, it } from "vitest";

import { OKParking } from "../src/form-package";
import { OKParkingModule } from "../src/module";

describe("OKParking", () => {
    it("loads the form's module", async () => {
        expect(await OKParking.load()).toBe(OKParkingModule);
    });
});
