import { describe, expect, it } from "vitest";

import CollisionPage from "../../../src/components/collision-page/collision-page";
import { collisionPage, getPageFieldIds, mountPage } from "../../fixtures/section";

describe("CollisionPage", () => {
    it("draws every section's boxes", async () => {
        const { page } = await mountPage(collisionPage, CollisionPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });
});
