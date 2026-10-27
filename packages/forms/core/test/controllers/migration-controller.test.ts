import { beforeEach, describe, expect, it } from "vitest";

import { ActivityEventArgs } from "../../src/controllers/controller-activity";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { IMigrationController } from "../../src/controllers/migration-controller";
import { PlateNumberMigration, PlateTypeMigration, plate, plateState, savedOn, TestEditionForm } from "../fixtures/edition-form";

/** What the form hands back for a report it brought forward from Rev. 07/2024 through both steps. */
const twoSteps = { data: savedOn("2028-01", { plateNumber: "ABC123" }), from: "2024-07", steps: [new PlateTypeMigration(), new PlateNumberMigration()] };

/** What the form hands back for a report already on its edition. */
const noSteps = { data: savedOn("2028-01", { plateNumber: "ABC123" }), from: "2028-01", steps: [] };

describe("MigrationController", () => {
    let controller: IMigrationController;
    let activity: Array<ActivityEventArgs["activity"]>;

    beforeEach(() => {
        const manager = new ControllerManager();
        manager.loadForm(new TestEditionForm());

        controller = manager.getController<IMigrationController>(IMigrationController);
        activity = [];
        // the manager relays what each controller reports, which is what the audit listens to
        manager.onActivity(args => activity.push(args.activity));
    });

    describe("load", () => {
        it("lists what changed on the way, in the order the steps ran", () => {
            controller.load(twoSteps);

            expect(controller.changes).toEqual(["Plate State was removed from the vehicle.", "Plate Type was added to the vehicle.", "Plate was renamed Plate Number."]);
            expect(controller.from).toBe("2024-07");
            expect(controller.isMigrated).toBe(true);
        });

        it("reports each step that ran, for the audit", () => {
            controller.load(twoSteps);

            expect(activity).toEqual([
                { kind: "report-migrated", from: "2024-07", to: "2026-10" },
                { kind: "report-migrated", from: "2026-10", to: "2028-01" }
            ]);
        });

        it("reports nothing, and holds no changes, for a report that was already on the form's edition", () => {
            controller.load(noSteps);

            expect(controller.changes).toEqual([]);
            expect(controller.isMigrated).toBe(false);
            expect(activity).toEqual([]);
        });

        /** A host's effect set up twice, as React's StrictMode sets them up, hands the same result again. */
        it("reports the steps once when handed the same result twice", () => {
            controller.load(twoSteps);
            controller.load(twoSteps);

            expect(activity).toHaveLength(2);
        });

        it("forgets the last report's steps when the next one is loaded", () => {
            controller.load(twoSteps);
            controller.load(noSteps);

            expect(controller.changes).toEqual([]);
            expect(controller.relocate(plateState)).toBe(plateState);
        });
    });

    describe("relocate", () => {
        it("follows a field through every step that moved it", () => {
            controller.load(twoSteps);

            expect(controller.relocate(plate)).toEqual({ ...plate, field: "plate-number" });
        });

        it("answers nothing for a field a step dropped", () => {
            controller.load(twoSteps);

            expect(controller.relocate(plateState)).toBeUndefined();
        });

        it("leaves a field where it was when nothing was loaded", () => {
            expect(controller.relocate(plate)).toBe(plate);
        });
    });

    describe("dispose", () => {
        it("forgets the steps and the edition the report came from", () => {
            controller.load(twoSteps);

            controller.dispose();

            expect(controller.changes).toEqual([]);
            expect(controller.from).toBeUndefined();
        });
    });
});
