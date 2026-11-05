import { describe, expect, it } from "vitest";

import { ViolationsMapper } from "../../../src/mapping/pages/violations-mapper";
import { emptyViolation, violation } from "../../fixtures/data";
import { createForm } from "../../fixtures/form";

const mapper = new ViolationsMapper();

/** The first unit page's violation rows, as a new report holds them. */
const createRows = async () => (await createForm()).getUnitPages()[0].getViolationsSection();

describe("ViolationsMapper", () => {
    it("returns every violation row it was given, in order", async () => {
        const records = [emptyViolation, violation];

        expect(mapper.extract(mapper.populate(await createRows(), records))).toEqual(records);
    });

    it("reports each row the page holds, an empty one included", async () => {
        expect(mapper.extract(await createRows())).toEqual([emptyViolation, emptyViolation]);
    });

    /** The page prints a fixed two rows, so a record carrying more has nowhere to put the rest. */
    it("leaves out records beyond the page's rows", async () => {
        expect(mapper.extract(mapper.populate(await createRows(), [violation, violation, violation]))).toEqual([violation, violation]);
    });
});
