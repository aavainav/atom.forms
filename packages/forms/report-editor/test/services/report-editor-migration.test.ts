import { describe, expect, it } from "vitest";
import { IMigrationController, ActivityEventArgs, ControllerManager, IFieldLocation } from "@forms/core";
import { IReviewComment, IReviewController } from "@forms/feature-review";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { WorkflowService } from "@forms/workflow";

import { IInitialForm, ReportEditorService } from "../../src/services/report-editor";
import { dataManagerWith } from "../fixtures/data-manager";
import { editionCatalog, savedOnFirstEdition } from "../fixtures/edition-forms";

const service = new ReportEditorService(editionCatalog, new ValueListService(), new ViolationService(), new WorkflowService());

/** A field on the vehicle, as a comment points at it. */
const onVehicle = (field: string): IFieldLocation => ({ field, page: "unit-page", pageOrdinal: 0, section: "vehicle-section", sectionOrdinal: 0 });

/** A comment the reviewer left on the target. */
function comment(id: string, target: IReviewComment["target"]): IReviewComment {
    return { at: 1, author: { id: "reviewer-1", name: "Sgt. Rivera" }, id, isResolved: false, source: "reviewer", target, text: "Check this." };
}

const onPlate = comment("on-plate", { ...onVehicle("plate"), level: "field" });
const onPlateState = comment("on-plate-state", { ...onVehicle("plate-state"), level: "field" });
const onSection = comment("on-section", { level: "section", page: "unit-page", pageOrdinal: 0, section: "vehicle-section", sectionOrdinal: 0 });

/** Opens what was loaded the way the report editor does, answering the comments review was given and what the audit heard. */
function open(initialForm: IInitialForm) {
    const controllers = new ControllerManager();
    const activity: Array<ActivityEventArgs["activity"]> = [];

    controllers.loadForm(initialForm.form);
    controllers.onActivity(args => activity.push(args.activity));
    service.restoreHistory(controllers, initialForm);

    return { activity, comments: controllers.getController<IReviewController>(IReviewController).comments, migration: controllers.getController<IMigrationController>(IMigrationController) };
}

describe("ReportEditorService, opening a report saved on an earlier edition", () => {
    describe("loadForm", () => {
        it("opens an unfinished report on the latest edition, brought forward", async () => {
            const initialForm = await service.loadForm({ name: "Edition" }, dataManagerWith({ record: { read: async () => ({ data: savedOnFirstEdition() }) } }));

            expect(initialForm.form.version).toBe("2026-10");
            expect(initialForm.migration?.from).toBe("2024-07");
            expect(initialForm.migration?.data).toEqual({ name: "Edition", status: "draft", type: "none", version: "2026-10", plateNumber: "ABC 123" });
        });

        it("keeps a finished report on the edition it was saved on, unmigrated", async () => {
            const initialForm = await service.loadForm({ name: "Edition" }, dataManagerWith({ record: { read: async () => ({ data: savedOnFirstEdition(), status: "approved" }) } }));

            expect(initialForm.form.version).toBe("2024-07");
            expect(initialForm.migration?.steps).toEqual([]);
        });

        it("runs no step for a report already on the edition it opens on", async () => {
            const initialForm = await service.loadForm({ name: "Edition" }, dataManagerWith({ record: { read: async () => ({ data: { ...savedOnFirstEdition(), version: "2026-10" } }) } }));

            expect(initialForm.migration?.steps).toEqual([]);
        });

        it("has nothing to migrate when there is no record", async () => {
            expect((await service.loadForm({ name: "Edition" })).migration).toBeUndefined();
        });
    });

    describe("restoreHistory", () => {
        it("moves a comment on a field that moved, and keeps one on a field that went where it was made", async () => {
            const initialForm = await service.loadForm({ name: "Edition" }, dataManagerWith({ record: { read: async () => ({ data: savedOnFirstEdition(), comments: [onPlate, onPlateState, onSection] }) } }));

            const { comments } = open(initialForm);

            expect(comments.map(each => each.target)).toEqual([{ ...onVehicle("plate-number"), level: "field" }, onPlateState.target, onSection.target]);
        });

        it("reports each step that ran, for the audit, and tells what changed", async () => {
            const initialForm = await service.loadForm({ name: "Edition" }, dataManagerWith({ record: { read: async () => ({ data: savedOnFirstEdition() }) } }));

            const { activity, migration } = open(initialForm);

            expect(activity).toContainEqual({ kind: "report-migrated", from: "2024-07", to: "2026-10" });
            expect(migration.changes).toEqual(["Plate was renamed Plate Number.", "Plate State was removed."]);
        });

        it("hands review the comments as they were when the report was not migrated", async () => {
            const comments = [onPlate, onPlateState];
            const initialForm = await service.loadForm({ name: "Edition" }, dataManagerWith({ record: { read: async () => ({ data: savedOnFirstEdition(), status: "approved", comments }) } }));

            expect(open(initialForm).comments).toBe(comments);
        });
    });
});
