import { describe, expect, it } from "vitest";
import { FieldModel, TValueType } from "@forms/core";

import CollisionPage from "../../../src/components/collision-page/collision-page";
import { collisionPage, getPageFieldIds, mountPage } from "../../fixtures/section";

/** Draws the page and its real sections over a real form. */
const mount = () => mountPage(collisionPage, CollisionPage);

/** Which of the columns across the top of the page holds a field's box; -1 for a box outside them. */
function columnsOf(container: HTMLElement): (field: FieldModel<TValueType>) => number {
    const columns = Array.from(container.querySelector(":scope > .f-form-stackpanel.flex-row")!.children);

    return field => columns.findIndex(column => column.contains(document.getElementById(field.id!)));
}

describe("CollisionPage", () => {
    it("draws a box for every field on the page", async () => {
        const { page } = await mount();

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    /** As the paper form lays them out. */
    it("lays three columns across the top: the collision with its route details and questions, the route and both intersections, then the city or town over the coordinates", async () => {
        const { container, page } = await mount();
        const columnOf = columnsOf(container);
        const collision = page.getCollisionSection();
        const route = page.getRouteSection();

        expect([collision.getDate(), route.getRailroadId(), collision.getSecondaryCrash()].map(columnOf)).toEqual([0, 0, 0]);
        expect([route.getCategory(), page.getBaseIntersectionSection().getCategory(), page.getSecondIntersectionSection().getCategory()].map(columnOf)).toEqual([1, 1, 1]);
        expect([collision.getCityOrTown(), page.getCoordinatesSection().getLatitude()].map(columnOf)).toEqual([2, 2]);
    });

    it("keeps the crash information band out of those columns", async () => {
        const { container, page } = await mount();

        expect(columnsOf(container)(page.getCollisionSection().getPicturesTaken())).toBe(-1);
    });
});
