import { describe, expect, it } from "vitest";

import FooterSection from "../../../src/components/front-page/footer-section";
import { expectEveryBoxWritesItsField, frontPage, mountSection } from "../../fixtures/section";

const mount = () => mountSection(frontPage, page => page.footerSection, FooterSection);

describe("FooterSection", () => {
    it("prints the summons notice", async () => {
        const { container } = await mount();

        expect(container.textContent).toContain("Present this summons to the trial court shown above");
    });

    it("draws the ticket number, writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mount());
    });
});
