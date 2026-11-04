import { describe, expect, it } from "vitest";

import { HeaderSection } from "../../../src/components/warning-page/header-section";
import { expectEveryBoxWritesItsField, mountSection, warningPage } from "../../fixtures/section";

describe("HeaderSection", () => {
    /** The host deals the warning its number, so nobody may change it. */
    it("draws the warning number closed", async () => {
        const mounted = await mountSection(warningPage, page => page.headerSection, HeaderSection);

        await expectEveryBoxWritesItsField(mounted, { closed: [mounted.section().warningNumber] });
    });

    it("titles the warning only on paper", async () => {
        await mountSection(warningPage, page => page.headerSection, HeaderSection);

        expect(Array.from(document.querySelectorAll(".f-show-in--paper"), title => title.textContent)).toEqual(["DEMO WARNING"]);
    });
});
