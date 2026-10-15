import { describe, expect, it } from "vitest";

import { PersonPageMapper } from "../../../src/mapping/pages/person-page-mapper";
import { passenger, person } from "../../fixtures/data";
import { createForm } from "../../fixtures/form";

const mapper = new PersonPageMapper();

describe("PersonPageMapper", () => {
    it("returns every person value it was given, passengers included", async () => {
        const page = (await createForm()).getPersonPages()[0];

        expect(mapper.extract(mapper.populate(page, person))).toEqual(person);
    });

    it("writes no more passengers than the page has rows", async () => {
        const page = (await createForm()).getPersonPages()[0];
        const populated = mapper.populate(page, { passengers: [passenger, passenger, passenger, passenger] });

        expect(mapper.extract(populated).passengers).toEqual([passenger, passenger, passenger]);
    });
});
