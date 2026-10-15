import { describe, expect, it } from "vitest";
import { ControllerManager, IFieldLocation, IReportData } from "@forms/core";

import { PlateTypeMigration } from "../../../../src/revisions/2026-10/migrations/plate-type-migration";
import { data as baseData } from "../../../fixtures/data";
import { createForm } from "../fixtures/form";

/** A full Rev. 07/2024 report, as it was saved. */
const saved: IReportData = { name: "Demo Crash Report", status: "draft", type: "crash", version: "2024-07", ...baseData };

/** A field on the vehicle, as a comment or a snapshot points at it. */
const onVehicle = (field: string): IFieldLocation => ({ field, page: "unit-page", pageOrdinal: 0, section: "vehicle-section", sectionOrdinal: 0 });

describe("PlateTypeMigration", () => {
    const migration = new PlateTypeMigration();

    it("drops the plate state from every unit, and keeps everything else as it was", async () => {
        const { vehiclePlateState, ...unit } = baseData.units[0];

        expect(await migration.migrate(saved)).toEqual({ ...saved, version: "2026-10", units: [unit] });
    });

    it("says what changed, for the officer", () => {
        expect(migration.changes).toEqual(["Plate State was removed from the vehicle.", "Plate Type was added to the vehicle."]);
    });

    it("drops a comment on the plate state, and leaves every other field where it was", () => {
        expect(migration.relocate(onVehicle("vehicle-plate-state"))).toBeUndefined();
        expect(migration.relocate(onVehicle("vehicle-plate"))).toEqual(onVehicle("vehicle-plate"));
    });

    /** Run as the viewer will run it: by the migration controller, over a Rev. 10/2026 form. */
    it("brings a saved Rev. 07/2024 report onto a Rev. 10/2026 form, the plate type empty", async () => {
        const controllers = new ControllerManager();
        const formController = controllers.loadForm(await createForm());

        const migrated = await controllers.getMigrationController().migrate(saved);
        const form = await formController.form.populate({ data: migrated });
        const { units } = form.extractData();

        expect(units).toEqual([expect.objectContaining({ vehiclePlate: "ABC 123", vehiclePlateType: { value: "", description: "" } })]);
        expect(units).toEqual([expect.not.objectContaining({ vehiclePlateState: expect.anything() })]);
    });
});
