import { describe, it } from "vitest";

import { DriverActionsSection } from "../../../src/components/person-page/driver-actions-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("DriverActionsSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(personPage, page => page.driverActionsSection, DriverActionsSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.distraction, TR310ValueListId.driverDistraction],
                [section.first, TR310ValueListId.driverAction],
                [section.second, TR310ValueListId.driverAction],
                [section.third, TR310ValueListId.driverAction],
                [section.fourth, TR310ValueListId.driverAction]
            ]
        });
    });
});
