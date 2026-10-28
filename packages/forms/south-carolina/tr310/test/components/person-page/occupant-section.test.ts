import { describe, it } from "vitest";

import { OccupantSection } from "../../../src/components/person-page/occupant-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("OccupantSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(personPage, page => page.occupantSection, OccupantSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.ejection, TR310ValueListId.ejection],
                [section.medicalFacilityTransport, TR310ValueListId.medicalFacilityTransport],
                [section.headInjury, TR310ValueListId.yesNo],
                [section.airBagDeployment, TR310ValueListId.airBagDeployment],
                [section.restraintDevice, TR310ValueListId.restraintDevice]
            ]
        });
    });
});
