import { describe, expect, it } from "vitest";

import TrialVehicleSection from "../../../src/components/trial-page/vehicle-section";
import { expectEveryBoxWritesItsField, mountSection, trialPage } from "../../fixtures/section";

const mount = () => mountSection(trialPage, page => page.vehicleSection, TrialVehicleSection);

describe("TrialVehicleSection", () => {
    it("draws a box for each of its fields, the vehicle types included, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mount());
    });

    it("writes the year back as a number", async () => {
        const mounted = await mount();
        const { year } = mounted.section();

        await mounted.type(year, "2021");

        expect(mounted.value(year)).toBe(2021);
    });
});
