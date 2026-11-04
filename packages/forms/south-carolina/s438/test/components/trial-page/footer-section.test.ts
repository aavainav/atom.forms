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

    /** The host deals it, and nobody may change it. */
    it("draws the ticket number closed", async () => {
        const mounted = await mount();

        await expectEveryBoxWritesItsField(mounted, { closed: mounted.fields });
    });
});
