import { describe, expect, it } from "vitest";

import FooterSection from "../../../src/components/front-page/footer-section";
import { expectEveryBoxWritesItsField, frontPage, mountSection } from "../../fixtures/section";

const mount = () => mountSection(frontPage, page => page.footerSection, FooterSection);

describe("FooterSection", () => {
    it("prints the summons notice", async () => {
        const { container } = await mount();

        expect(container.textContent).toContain("Present this summons to the trial court shown above");
    });

    /** The host deals it, and nobody may change it. */
    it("draws the ticket number closed", async () => {
        const mounted = await mount();

        await expectEveryBoxWritesItsField(mounted, { closed: mounted.fields });
    });
});
