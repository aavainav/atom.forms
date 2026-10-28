import { describe, expect, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { VehicleSection } from "../../../../../src/revisions/2026-10/components/unit-page/vehicle-section";
import { DemoCrashValueListId } from "../../../../../src/revisions/2026-10/value-lists";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../../../fixtures/section";
import { createForm, schema } from "../../fixtures/form";

const mount = () => mountSection(unitPage, () => schema.vehicleSection, VehicleSection, createForm);

describe("VehicleSection, Rev. 10/2026", () => {
    it("draws a box for each of its fields, each writing to its own field, the plate type from the edition's own list", async () => {
        const mounted = await mount();
        const { make, model, plateType } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { lists: [[make, ValueListId.vehicleMake], [model, ValueListId.vehicleModel], [plateType, DemoCrashValueListId.plateType]] });
    });

    it("draws no plate state box", async () => {
        const { container } = await mount();

        expect(container.textContent).not.toContain("Plate State");
    });
});
