import { describe, expect, it } from "vitest";

import { DemoCrashFormBase } from "../../../../src/models/demo-crash-form-base";
import { DemoCrashValueListId } from "../../../../src/revisions/2026-10/value-lists";
import { createForm as createBaseForm } from "../../../fixtures/form";
import { createForm } from "../fixtures/form";

/** The names of the fields the edition's vehicle section defines. */
const vehicleFields = (form: DemoCrashFormBase<object>) => form.getUnitPages()[0].vehicleSection.children.map(field => field.name);

describe("DemoCrashFormModel, Rev. 10/2026", () => {
    it("is version 2026-10, brought forward from 2024-07 by one step", async () => {
        const form = await createForm();

        expect(form.version).toBe("2026-10");
        expect(form.migrations.map(step => `${step.from} -> ${step.to}`)).toEqual(["2024-07 -> 2026-10"]);
    });

    it("draws on the plate type list as well as the base's", async () => {
        const form = await createForm();

        expect(form.valueListIds).toContain(DemoCrashValueListId.plateType);
        expect(form.valueListIds).toContain(DemoCrashValueListId.injuryStatus);
    });

    it("holds a plate type on the vehicle, and no plate state", async () => {
        expect(vehicleFields(await createForm())).toEqual(["vehicle-year", "vehicle-make", "vehicle-model", "vehicle-plate", "vehicle-plate-type"]);
    });

    /** The base's page and section classes build both editions, and neither changes the other. */
    it("leaves a Rev. 07/2024 report, built alongside it, with its own plate state", async () => {
        await createForm();

        expect(vehicleFields(await createBaseForm())).toEqual(["vehicle-year", "vehicle-make", "vehicle-model", "vehicle-plate", "vehicle-plate-state"]);
    });

    it("opens with the base's layout and stamps, as an edition takes them from the base", async () => {
        const form = await createForm();

        expect(form.getPersonPages()).toHaveLength(1);
        expect(form.getUnitPages()).toHaveLength(1);
        expect(form.getCollisionPage().getCollisionSection().getDate().getIsEnabled()).toBe(false);
    });
});
