import { describe, expect, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import ViolatorSection from "../../../src/components/front-page/violator-section";
import { S438ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, frontPage, mountSection } from "../../fixtures/section";

const mount = () => mountSection(frontPage, page => page.violatorSection, ViolatorSection);

describe("ViolatorSection", () => {
    it("draws a box for each of its fields, each writing to its own field, but not race and sex, which only the trial copy draws", async () => {
        const mounted = await mount();
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.state, ValueListId.state],
                [section.driverLicenseState, ValueListId.state],
                [section.driverLicenseClass, S438ValueListId.licenseClass],
                [section.hairColor, S438ValueListId.hairColor],
                [section.eyeColor, S438ValueListId.eyeColor]
            ],
            notDrawn: [section.race, section.sex],
            oneOf: [[section.commercialDriverLicenseYes, section.commercialDriverLicenseNo]]
        });
    });

    it("fills the date of birth as mm/dd/yyyy as it is typed", async () => {
        const mounted = await mount();
        const { dateOfBirth } = mounted.section();

        await mounted.type(dateOfBirth, "04121988");

        expect(mounted.value(dateOfBirth)).toBe("04/12/1988");
    });

    it("takes a ZIP+4 with its dash written in", async () => {
        const mounted = await mount();
        const { zipCode } = mounted.section();

        await mounted.type(zipCode, "292011234");

        expect(mounted.value(zipCode)).toBe("29201-1234");
    });

    it("writes the weight back as a number", async () => {
        const mounted = await mount();
        const { weight } = mounted.section();

        await mounted.type(weight, "185");

        expect(mounted.value(weight)).toBe(185);
    });

    it("draws the CDL answers as radios", async () => {
        const mounted = await mount();
        const { commercialDriverLicenseNo, commercialDriverLicenseYes } = mounted.section();

        expect(mounted.box(commercialDriverLicenseYes)).toHaveProperty("type", "radio");
        expect(mounted.box(commercialDriverLicenseNo)).toHaveProperty("type", "radio");
    });

    it("answers CDL with the box picked, clearing the other", async () => {
        const mounted = await mount();
        const { commercialDriverLicenseNo, commercialDriverLicenseYes } = mounted.section();

        await mounted.enter(commercialDriverLicenseYes);
        await mounted.enter(commercialDriverLicenseNo);

        expect([mounted.value(commercialDriverLicenseYes), mounted.value(commercialDriverLicenseNo)]).toEqual([false, true]);
    });
});
