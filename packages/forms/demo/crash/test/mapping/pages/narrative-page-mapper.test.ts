import { describe, expect, it } from "vitest";

import { NarrativePageMapper } from "../../../src/mapping/pages/narrative-page-mapper";
import { narrative } from "../../fixtures/data";
import { createForm } from "../../fixtures/form";

const mapper = new NarrativePageMapper();

describe("NarrativePageMapper", () => {
    it("returns every narrative value it was given", async () => {
        const page = (await createForm()).getNarrativePage();

        expect(mapper.extract(mapper.populate(page, narrative))).toEqual(narrative);
    });
});
