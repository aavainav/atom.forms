import { describe, it } from "vitest";

import TrialArrestingOfficerSection from "../../../src/components/trial-page/arresting-officer-section";
import { expectEveryBoxWritesItsField, mountSection, trialPage } from "../../fixtures/section";

describe("TrialArrestingOfficerSection", () => {
    it("draws a box for each of its fields, when the bail was received included, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(trialPage, page => page.arrestingOfficerSection, TrialArrestingOfficerSection));
    });
});
