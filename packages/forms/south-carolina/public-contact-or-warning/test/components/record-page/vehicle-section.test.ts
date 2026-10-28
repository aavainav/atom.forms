import { describe, expect, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { VehicleSection } from "../../../src/components/record-page/vehicle-section";
import { expectEveryBoxWritesItsField, mountSection, recordPage } from "../../fixtures/section";

const mount = () => mountSection(recordPage, page => page.vehicleSection, VehicleSection);

describe("VehicleSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { lists: [[section.state, ValueListId.state], [section.make, ValueListId.vehicleMake], [section.model, ValueListId.vehicleModel]] });
    });

    it("writes the year back as a number", async () => {
        const mounted = await mount();
        const { year } = mounted.section();

        await mounted.type(year, "2021");

        expect(mounted.value(year)).toBe(2021);
    });

    it("keeps the model shut, and says why, until a make is chosen, and opens it once one is", async () => {
        const mounted = await mount();
        const { make, model } = mounted.section();

        expect(mounted.box(model)).toHaveProperty("disabled", true);
        expect(mounted.box(model)!.textContent).toContain("Select a make first");

        await mounted.enter(make);

        expect(mounted.box(model)).toHaveProperty("disabled", false);
    });
});
