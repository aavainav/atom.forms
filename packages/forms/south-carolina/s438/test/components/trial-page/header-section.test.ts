import { describe, expect, it } from "vitest";

import TrialHeaderSection from "../../../src/components/trial-page/header-section";
import { expectEveryBoxWritesItsField, mountSection, trialPage } from "../../fixtures/section";

const mount = () => mountSection(trialPage, page => page.headerSection, TrialHeaderSection);

describe("TrialHeaderSection", () => {
    it("draws the void answer and the notes, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mount());
    });

    it("prints the ticket's title", async () => {
        const { container } = await mount();

        expect(container.textContent).toContain("UNIFORM TRAFFIC TICKET");
    });
});
