import { describe, expect, it } from "vitest";

import { VehicleSection } from "../../../src/components/unit-page/vehicle-section";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

/** Two makes, so the make can be changed. */
const lists = { getVehicleMakeOptions: [{ value: "FORD", description: "Ford" }, { value: "HOND", description: "Honda" }] };

const mount = () => mountSection(unitPage, page => page.vehicleSection, VehicleSection, lists);

describe("VehicleSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mount());
    });

    it("keeps the model shut, saying why, until a make is picked", async () => {
        const mounted = await mount();
        const { make, model } = mounted.section();

        expect((mounted.box(model) as HTMLButtonElement).disabled).toBe(true);
        expect(mounted.box(model)!.textContent).toBe("Select a make first");

        await mounted.enter(make, "FORD");

        expect((mounted.box(model) as HTMLButtonElement).disabled).toBe(false);
        expect(mounted.box(model)!.textContent).toBe("");
    });

    it("clears the model when the make is changed", async () => {
        const mounted = await mount();
        const { make, model } = mounted.section();

        await mounted.enter(make, "FORD");
        await mounted.enter(model);
        expect(mounted.value(model)).not.toEqual({ value: "", description: "" });

        await mounted.enter(make, "HOND");

        expect(mounted.value(make)).toEqual({ value: "HOND", description: "Honda" });
        expect(mounted.value(model)).toEqual({ value: "", description: "" });
    });
});
