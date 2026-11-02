import { describe, expect, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import TrialViolatorSection from "../../../src/components/trial-page/violator-section";
import { S438ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, trialPage } from "../../fixtures/section";

const mount = () => mountSection(trialPage, page => page.violatorSection, TrialViolatorSection);

describe("TrialViolatorSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.state, ValueListId.state],
                [section.driverLicenseState, ValueListId.state],
                [section.driverLicenseClass, S438ValueListId.licenseClass],
                [section.race, S438ValueListId.race],
                [section.sex, S438ValueListId.gender],
                [section.hairColor, S438ValueListId.hairColor],
                [section.eyeColor, S438ValueListId.eyeColor]
            ],
            oneOf: [[section.commercialDriverLicenseYes, section.commercialDriverLicenseNo]]
        });
    });

    it("writes the weight back as a number", async () => {
        const mounted = await mount();
        const { weight } = mounted.section();

        await mounted.type(weight, "180");

        expect(mounted.value(weight)).toBe(180);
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
