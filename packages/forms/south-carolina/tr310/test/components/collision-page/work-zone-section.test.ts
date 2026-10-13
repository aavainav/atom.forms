import { describe, expect, it } from "vitest";

import { WorkZoneSection } from "../../../src/components/collision-page/work-zone-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

/** The yes/no/unknown list the Work Zone Related box draws from. */
const lists = { getYesNoUnknownOptions: [{ value: "1", description: "Yes" }, { value: "2", description: "No" }] };

const mount = () => mountSection(collisionPage, page => page.workZoneSection, WorkZoneSection, lists);

describe("WorkZoneSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mount());
    });

    it("keeps the detail boxes shut until the collision is work-zone related", async () => {
        const mounted = await mount();
        const section = mounted.section();
        const details = [section.crashLocation, section.type, section.workerPresent, section.lawEnforcement];
        const isClosed = () => details.map(field => (mounted.box(field) as HTMLButtonElement).disabled);

        expect(isClosed()).toEqual([true, true, true, true]);

        await mounted.enter(section.related, "2");
        expect(isClosed()).toEqual([true, true, true, true]);

        await mounted.enter(section.related, "1");
        expect(isClosed()).toEqual([false, false, false, false]);
    });
});
