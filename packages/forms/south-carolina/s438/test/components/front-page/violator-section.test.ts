import { afterEach, describe, expect, it } from "vitest";

import ViolatorSection from "../../../src/components/front-page/violator-section";
import { click, getInput, mountFrontSection, type, unmountAll } from "../../fixtures/mount";

afterEach(unmountAll);

describe("ViolatorSection", () => {
    it("draws a box for every field but race and sex, which are not wired up yet", async () => {
        const { section } = await mountFrontSection(page => page.violatorSection, ViolatorSection);

        [
            section.getFirstName(), section.getMiddleName(), section.getLastName(), section.getStreetAddress(), section.getCity(),
            section.getState(), section.getZipCode(), section.getDriverLicenseState(), section.getDriverLicenseNumber(),
            section.getDriverLicenseClass(), section.getCommercialDriverLicenseYes(), section.getCommercialDriverLicenseNo(),
            section.getDateOfBirth(), section.getHeight(), section.getWeight(), section.getHairColor(), section.getEyeColor()
        ].forEach(field => expect(() => getInput(field.id)).not.toThrow());

        expect(document.getElementById(section.getRace().id!)).toBeNull();
        expect(document.getElementById(section.getSex().id!)).toBeNull();
    });

    it("writes what is typed back to its own field", async () => {
        const { section, setValue } = await mountFrontSection(page => page.violatorSection, ViolatorSection);

        type(getInput(section.getLastName().id), "Whitfield");

        expect(setValue).toHaveBeenCalledWith(section.lastName, "Whitfield");
    });

    it("fills the date of birth as mm/dd/yyyy as it is typed", async () => {
        const { section, setValue } = await mountFrontSection(page => page.violatorSection, ViolatorSection);

        type(getInput(section.getDateOfBirth().id), "04121988");

        expect(setValue).toHaveBeenCalledWith(section.dateOfBirth, "04/12/1988");
    });

    it("takes a ZIP+4 with its dash written in", async () => {
        const { section, setValue } = await mountFrontSection(page => page.violatorSection, ViolatorSection);

        type(getInput(section.getZipCode().id), "292011234");

        expect(setValue).toHaveBeenCalledWith(section.zipCode, "29201-1234");
    });

    it("writes the weight back as a number", async () => {
        const { section, setValue } = await mountFrontSection(page => page.violatorSection, ViolatorSection);

        type(getInput(section.getWeight().id), "185");

        expect(setValue).toHaveBeenCalledWith(section.weight, 185);
    });

    it("draws the CDL answers as radios", async () => {
        const { section } = await mountFrontSection(page => page.violatorSection, ViolatorSection);

        expect(getInput(section.getCommercialDriverLicenseYes().id).type).toBe("radio");
        expect(getInput(section.getCommercialDriverLicenseNo().id).type).toBe("radio");
    });

    it("answers CDL with the box picked, clearing the other in the same update", async () => {
        const { section, update } = await mountFrontSection(page => page.violatorSection, ViolatorSection);

        click(getInput(section.getCommercialDriverLicenseNo().id));
        const answered = update.mock.calls[0][0].update(section.selectCommercialDriverLicense(section.commercialDriverLicenseYes));

        expect(answered.getCommercialDriverLicenseNo().getValue()).toBe(true);
        expect(answered.getCommercialDriverLicenseYes().getValue()).toBe(false);
    });
});
