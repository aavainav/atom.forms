import { afterEach, describe, expect, it } from "vitest";

import TrialViolatorSection from "../../../src/components/trial-page/violator-section";
import { click, getFieldIds, getInput, mountTrialSection, type, unmountAll } from "../../fixtures/mount";

afterEach(unmountAll);

describe("TrialViolatorSection", () => {
    it("draws a box for every field in the section", async () => {
        const { definition, section } = await mountTrialSection(page => page.violatorSection, TrialViolatorSection);

        getFieldIds(section, definition).forEach(id => expect(() => getInput(id)).not.toThrow());
    });

    it("writes what is typed back to its own field", async () => {
        const { section, setValue } = await mountTrialSection(page => page.violatorSection, TrialViolatorSection);

        type(getInput(section.getFirstName().id), "Casey");

        expect(setValue).toHaveBeenCalledWith(section.firstName, "Casey");
    });

    it("writes the weight back as a number", async () => {
        const { section, setValue } = await mountTrialSection(page => page.violatorSection, TrialViolatorSection);

        type(getInput(section.getWeight().id), "180");

        expect(setValue).toHaveBeenCalledWith(section.weight, 180);
    });

    it("draws the CDL answers as radios", async () => {
        const { section } = await mountTrialSection(page => page.violatorSection, TrialViolatorSection);

        expect(getInput(section.getCommercialDriverLicenseYes().id).type).toBe("radio");
        expect(getInput(section.getCommercialDriverLicenseNo().id).type).toBe("radio");
    });

    it("answers CDL with the box picked, clearing the other in the same update", async () => {
        const { section, update } = await mountTrialSection(page => page.violatorSection, TrialViolatorSection);

        click(getInput(section.getCommercialDriverLicenseNo().id));
        const answered = update.mock.calls[0][0].update(section.selectCommercialDriverLicense(section.commercialDriverLicenseYes));

        expect(answered.getCommercialDriverLicenseNo().getValue()).toBe(true);
        expect(answered.getCommercialDriverLicenseYes().getValue()).toBe(false);
    });
});
