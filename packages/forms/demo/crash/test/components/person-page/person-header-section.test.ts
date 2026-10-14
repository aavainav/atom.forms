import { describe, it } from "vitest";

import { PersonHeaderSection } from "../../../src/components/person-page/person-header-section";
import { personPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("PersonHeaderSection", () => {
    /** The form numbers its people and units; the link to the unit is hidden and never drawn. */
    it("draws the Person # and Unit # closed", async () => {
        const mounted = await mountSection(personPage, page => page.personHeaderSection, PersonHeaderSection);
        const { personNumber, unitNumber } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { closed: [personNumber, unitNumber] });
    });
});
