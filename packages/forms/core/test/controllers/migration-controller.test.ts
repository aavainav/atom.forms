import { beforeEach, describe, expect, it } from "vitest";

import { ActivityEventArgs } from "../../src/controllers/controller-activity";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { IMigrationController } from "../../src/controllers/migration-controller";
import { plate, plateState, savedOn, TestEditionForm } from "../fixtures/edition-form";

describe("MigrationController", () => {
    let controller: IMigrationController;
    let activity: Array<ActivityEventArgs["activity"]>;

    beforeEach(() => {
        const manager = new ControllerManager();
        manager.loadForm(new TestEditionForm());

        controller = manager.getMigrationController();
        activity = [];
        // the manager relays what each controller reports, which is what the audit listens to
        manager.onActivity(args => activity.push(args.activity));
    });

    describe("migrate", () => {
        it("brings a report two editions behind up to the form's, a step at a time", async () => {
            const migrated = await controller.migrate(savedOn("07-2024", { plate: "ABC123", plateState: "SC" }));

            expect(migrated).toEqual(savedOn("01-2028", { plateNumber: "ABC123" }));
        });

        it("lists what changed on the way, in the order the steps ran", async () => {
            await controller.migrate(savedOn("07-2024", { plate: "ABC123" }));

            expect(controller.changes).toEqual(["Plate State was removed from the vehicle.", "Plate Type was added to the vehicle.", "Plate was renamed Plate Number."]);
            expect(controller.from).toBe("07-2024");
        });

        it("reports each step it ran, for the audit", async () => {
            await controller.migrate(savedOn("07-2024", { plate: "ABC123" }));

            expect(activity).toEqual([
                { kind: "report-migrated", from: "07-2024", to: "10-2026" },
                { kind: "report-migrated", from: "10-2026", to: "01-2028" }
            ]);
        });

        it("starts a report one edition behind from the step for its edition", async () => {
            await controller.migrate(savedOn("10-2026", { plate: "ABC123" }));

            expect(controller.changes).toEqual(["Plate was renamed Plate Number."]);
        });

        it("hands back a report already on the form's edition as it was", async () => {
            const report = savedOn("01-2028", { plateNumber: "ABC123" });

            expect(await controller.migrate(report)).toBe(report);
            expect(controller.changes).toEqual([]);
            expect(activity).toEqual([]);
        });

        /** A template or preset names no edition, and is taken as the form's own. */
        it("hands back a report naming no edition as it was", async () => {
            const template = savedOn("", { plateNumber: "ABC123" });

            expect(await controller.migrate(template)).toBe(template);
            expect(controller.changes).toEqual([]);
        });

        it("throws for a report from an edition the form has no step for", async () => {
            await expect(controller.migrate(savedOn("01-2020", { plate: "ABC123" })))
                .rejects.toThrowError(`"Edition Form" 01-2028 has no step bringing a report from 01-2020.`);
        });

        it("forgets the last report's steps when the next one is migrated", async () => {
            await controller.migrate(savedOn("07-2024", { plate: "ABC123" }));
            await controller.migrate(savedOn("01-2028", { plateNumber: "ABC123" }));

            expect(controller.changes).toEqual([]);
            expect(controller.relocate(plateState)).toBe(plateState);
        });
    });

    describe("relocate", () => {
        it("follows a field through every step that moved it", async () => {
            await controller.migrate(savedOn("07-2024", { plate: "ABC123" }));

            expect(controller.relocate(plate)).toEqual({ ...plate, field: "plate-number" });
        });

        it("answers nothing for a field a step dropped", async () => {
            await controller.migrate(savedOn("07-2024", { plate: "ABC123" }));

            expect(controller.relocate(plateState)).toBeUndefined();
        });

        it("leaves a field where it was when no report was migrated", () => {
            expect(controller.relocate(plate)).toBe(plate);
        });
    });

    describe("dispose", () => {
        it("forgets the steps and the edition the report came from", async () => {
            await controller.migrate(savedOn("07-2024", { plate: "ABC123" }));

            controller.dispose();

            expect(controller.changes).toEqual([]);
            expect(controller.from).toBeUndefined();
        });
    });
});
