import { describe, expect, it } from "vitest";

import { WorkZoneSection } from "../../../src/components/collision-page/work-zone-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

const mount = () => mountSection(collisionPage, page => page.workZoneSection, WorkZoneSection);

describe("WorkZoneSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.related, TR310ValueListId.yesNoUnknown],
                [section.crashLocation, TR310ValueListId.workZoneCrashLocation],
                [section.type, TR310ValueListId.workZoneType],
                [section.workerPresent, TR310ValueListId.workZonePresence],
                [section.lawEnforcement, TR310ValueListId.workZonePresence]
            ]
        });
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
