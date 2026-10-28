import { describe, expect, it } from "vitest";

import TrialFooterSection from "../../../src/components/trial-page/footer-section";
import { expectEveryBoxWritesItsField, mountSection, trialPage } from "../../fixtures/section";

const mount = () => mountSection(trialPage, page => page.footerSection, TrialFooterSection);

describe("TrialFooterSection", () => {
    it("says which copy of the ticket this is", async () => {
        const { container } = await mount();

        expect(container.textContent).toContain("Electronic Copy - Trial");
        expect(container.textContent).toContain("Officer / Driver's Record");
    });

    it("draws the ticket number, writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mount());
    });
});
