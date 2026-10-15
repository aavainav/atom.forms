import { describe, expect, it } from "vitest";

import { VehicleSection } from "../../../../../src/revisions/2026-10/components/unit-page/vehicle-section";
import { DemoCrashValueListId } from "../../../../../src/revisions/2026-10/value-lists";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../../../fixtures/section";
import { createForm, schema } from "../../fixtures/form";

/** Two makes, so the make can be changed, and the plate types the edition's own list offers. */
const lists = {
    getVehicleMakeOptions: [{ value: "FORD", description: "Ford" }, { value: "HOND", description: "Honda" }],
    [DemoCrashValueListId.plateType]: [{ value: "PC", description: "PASSENGER CAR" }, { value: "TK", description: "TRUCK" }]
};

const mount = () => mountSection(unitPage, () => schema.vehicleSection, VehicleSection, lists, createForm);

describe("VehicleSection, Rev. 10/2026", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mount());
    });

    it("offers the plate types from the edition's own list", async () => {
        const mounted = await mount();

        await mounted.enter(mounted.section().plateType, "TK");

        expect(mounted.value(mounted.section().plateType)).toEqual({ value: "TK", description: "TRUCK" });
    });

    it("draws no plate state box", async () => {
        const { container } = await mount();

        expect(container.textContent).not.toContain("Plate State");
    });
});
