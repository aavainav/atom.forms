import { describe, it } from "vitest";

import { OfficerSection } from "../../../src/components/warning-page/officer-section";
import { expectEveryBoxWritesItsField, mountSection, warningPage } from "../../fixtures/section";

describe("OfficerSection", () => {
    /** Issuing the warning stamps its date and time, so nobody types them. */
    it("draws a box for each of its fields, the issued date and time closed", async () => {
        const mounted = await mountSection(warningPage, page => page.officerSection, OfficerSection);
        const { issuedDate, issuedTime } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { closed: [issuedDate, issuedTime] });
    });
});
