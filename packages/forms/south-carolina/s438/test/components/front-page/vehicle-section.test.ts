import { describe, expect, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import VehicleSection from "../../../src/components/front-page/vehicle-section";
import { expectEveryBoxWritesItsField, frontPage, mountSection } from "../../fixtures/section";

const mount = () => mountSection(frontPage, page => page.vehicleSection, VehicleSection);

describe("VehicleSection", () => {
    it("draws the plate, state, make and year, each writing to its own field, but not the vehicle types", async () => {
        const mounted = await mount();
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [[section.licenseState, ValueListId.state], [section.make, ValueListId.vehicleMake]],
            notDrawn: [section.auto, section.bicycle, section.combination, section.commercial, section.hazardousMaterials, section.moped, section.motorcycle, section.pedestrian, section.other]
        });
    });

    it("writes the year back as a number", async () => {
        const mounted = await mount();
        const { year } = mounted.section();

        await mounted.type(year, "2021");

        expect(mounted.value(year)).toBe(2021);
    });
});
