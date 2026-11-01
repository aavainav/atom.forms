import { describe, expect, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { VehicleSection } from "../../../src/components/unit-page/vehicle-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { standInDescription } from "../../fixtures/mount";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

const mount = () => mountSection(unitPage, page => page.vehicleSection, VehicleSection);

describe("VehicleSection", () => {
    /** The extent of damage is drawn by its own part. */
    it("draws a box for each of its fields but the extent of damage, each writing to its own field", async () => {
        const mounted = await mount();
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.status, TR310ValueListId.unitStatus],
                [section.state, ValueListId.state],
                [section.hitAndRun, TR310ValueListId.yesNo],
                [section.make, ValueListId.vehicleMake],
                [section.model, ValueListId.vehicleModel]
            ],
            only: mounted.fields.filter(field => field !== section.damageExtent)
        });
    });

    it("keeps the model shut, saying why, until a make is picked", async () => {
        const mounted = await mount();
        const { make, model } = mounted.section();

        expect(mounted.box(model)).toHaveProperty("disabled", true);
        expect(mounted.box(model)!.textContent).toBe("Select a make first");

        await mounted.enter(make);

        expect(mounted.box(model)).toHaveProperty("disabled", false);
        expect(mounted.box(model)!.textContent).toBe("");
    });

    it("clears the model when the make is changed", async () => {
        const mounted = await mount();
        const { make, model } = mounted.section();

        await mounted.enter(make);
        await mounted.enter(model);
        expect(mounted.value(model)).not.toEqual({ value: "", description: "" });

        await mounted.enter(make, "2");

        expect(mounted.value(make)).toEqual({ value: "2", description: standInDescription(ValueListId.vehicleMake, 2) });
        expect(mounted.value(model)).toEqual({ value: "", description: "" });
    });
});
