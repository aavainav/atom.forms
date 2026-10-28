import { describe, it } from "vitest";

import { RoadwaySection } from "../../../src/components/unit-page/roadway-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("RoadwaySection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(unitPage, page => page.roadwaySection, RoadwaySection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.grade, TR310ValueListId.roadwayGrade],
                [section.alignment, TR310ValueListId.roadwayAlignment],
                [section.vehicleActionPriorToImpact, TR310ValueListId.vehicleActionPriorToImpact],
                [section.trafficControlDeviceFirst, TR310ValueListId.trafficControlDevice],
                [section.trafficControlDeviceSecond, TR310ValueListId.trafficControlDevice],
                [section.trafficControlDeviceThird, TR310ValueListId.trafficControlDevice],
                [section.trafficControlDeviceFourth, TR310ValueListId.trafficControlDevice],
                [section.vehicleContributingCircumstances, TR310ValueListId.vehicleContributingCircumstance]
            ]
        });
    });
});
