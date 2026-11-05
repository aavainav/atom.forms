import { describe, expect, it } from "vitest";

import { UnitPageMapper } from "../../../src/mapping/pages/unit-page-mapper";
import { unit } from "../../fixtures/data";
import { createForm } from "../../fixtures/form";

const mapper = new UnitPageMapper();

describe("UnitPageMapper", () => {
    it("returns every unit value it was given, the vehicle and violation rows included", async () => {
        const page = (await createForm()).getUnitPages()[0];

        expect(mapper.extract(mapper.populate(page, unit))).toEqual(unit);
    });
});
