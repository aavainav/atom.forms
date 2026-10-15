import { describe, expect, it } from "vitest";

import { UnitPageMapper } from "../../../../src/revisions/2026-10/mapping/unit-page-mapper";
import { unit } from "../fixtures/data";
import { createForm } from "../fixtures/form";

const mapper = new UnitPageMapper();

describe("UnitPageMapper, Rev. 10/2026", () => {
    it("returns every unit value it was given, the plate type included", async () => {
        const page = (await createForm()).getUnitPages()[0];

        expect(mapper.extract(mapper.populate(page, unit))).toEqual(unit);
    });
});
