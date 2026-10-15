import { describe, expect, it } from "vitest";

import { CollisionPageMapper } from "../../../src/mapping/pages/collision-page-mapper";
import { collision } from "../../fixtures/data";
import { createForm } from "../../fixtures/form";

const mapper = new CollisionPageMapper();

describe("CollisionPageMapper", () => {
    it("returns every collision value it was given", async () => {
        const page = (await createForm()).getCollisionPage();

        expect(mapper.extract(mapper.populate(page, collision))).toEqual(collision);
    });

    it("closes a box the host marks read-only, and leaves the others open", async () => {
        const page = mapper.populate((await createForm()).getCollisionPage(), collision, { officerName: true });

        expect(page.getOfficerSection().getOfficerName().getIsEnabled()).toBe(false);
        expect(page.getOfficerSection().getBadgeNumber().getIsEnabled()).toBe(true);
    });
});
