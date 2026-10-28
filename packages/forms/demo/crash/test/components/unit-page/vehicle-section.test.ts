import { describe, expect, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { VehicleSection } from "../../../src/components/unit-page/vehicle-section";
import { createForm } from "../../fixtures/form";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";
import { createValueLists } from "../../fixtures/service";

const mount = () => mountSection(unitPage, page => page.vehicleSection, VehicleSection);

describe("VehicleSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();
        const { make, model, plateState } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { lists: [[make, ValueListId.vehicleMake], [model, ValueListId.vehicleModel], [plateState, ValueListId.state]] });
    });

    it("keeps the model shut, saying why, until a make is picked", async () => {
        const mounted = await mount();
        const { make, model } = mounted.section();

        expect((mounted.box(model) as HTMLButtonElement).disabled).toBe(true);
        expect(mounted.box(model)!.textContent).toBe("Select a make first");

        await mounted.enter(make);

        expect((mounted.box(model) as HTMLButtonElement).disabled).toBe(false);
    });

    it("clears the model when the make is changed", async () => {
        const mounted = await mount();
        const { make, model } = mounted.section();

        await mounted.enter(make);
        await mounted.enter(model);
        await mounted.enter(make, "2");

        expect(mounted.value(model)).toEqual({ value: "", description: "" });
    });

    /** The real make list runs to thousands, and the box shows only the first few until the officer searches. */
    it("finds a make further down the real list by searching", async () => {
        const mounted = await mountSection(unitPage, page => page.vehicleSection, VehicleSection, createForm, createValueLists());
        const { make } = mounted.section();

        await mounted.enter(make, "FORD");

        expect(mounted.value(make)).toEqual({ value: "FORD", description: "FORD" });
    });
});
