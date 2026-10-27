import { beforeEach, describe, expect, it, vi } from "vitest";
import { fake } from "@common/testing";
import { ControllerManager, IOptionValue, PersonDropzoneFields, VehicleDropzoneFields, ViolationDropzoneFields } from "@forms/core";
import { IValueListService, ValueListService } from "@forms/value-lists";
import { IViolation } from "@forms/violations";

import { CitationChargeDropzone } from "../../src/models/citation-page/dropzones/citation-charge-dropzone";
import { CitationVehicleDropzone } from "../../src/models/citation-page/dropzones/citation-vehicle-dropzone";
import { CitationViolatorDropzone } from "../../src/models/citation-page/dropzones/citation-violator-dropzone";
import { DemoCitationFormModel } from "../../src/models/demo-citation-form";
import { DemoCitationService } from "../../src/services/demo-citation";
import { createForm } from "../fixtures/form";

const speeding: IViolation = { id: "speeding", code: "DC-101", description: "Speeding", statute: "DC 1-101", fine: 150 };
const redLight: IViolation = { id: "red-light", code: "DC-121", description: "Running a red light", statute: "DC 1-121", fine: 125 };

describe("DemoCitationService", () => {
    // applying violations and drops never touches the value list service
    const service = new DemoCitationService({} as IValueListService);
    let controllers: ControllerManager;

    const form = () => controllers.getFormController<DemoCitationFormModel>().form;

    beforeEach(async () => {
        controllers = new ControllerManager();
        controllers.loadForm(await createForm());
    });

    describe("applyViolations", () => {
        it("writes the first violation onto the first page, locking the boxes it filled", async () => {
            await service.applyViolations(controllers, [speeding], DemoCitationFormModel);

            const charge = form().getCitationPages()[0].getChargeSection();
            expect([charge.getStatute().getValue(), charge.getDescription().getValue(), charge.getFine().getValue()]).toEqual(["DC 1-101", "Speeding", 150]);
            expect([charge.getStatute().getIsEnabled(), charge.getDescription().getIsEnabled(), charge.getFine().getIsEnabled()]).toEqual([false, false, false]);
        });

        it("adds a page per further violation, each taking the first page's date, time and place, and the shared sections", async () => {
            await service.applyViolations(controllers, [speeding, redLight], DemoCitationFormModel);

            const [first, second] = form().getCitationPages();
            expect(second.getChargeSection().getStatute().getValue()).toBe("DC 1-121");
            expect(second.getChargeSection().getViolationDate().getValue()).toBe(first.getChargeSection().getViolationDate().getValue());
            expect(second.getChargeSection().getViolationTime().getValue()).toBe(first.getChargeSection().getViolationTime().getValue());
        });

        it("adds pages after those already charged, rather than rewriting them", async () => {
            await service.applyViolations(controllers, [speeding], DemoCitationFormModel);
            await service.applyViolations(controllers, [redLight], DemoCitationFormModel);

            expect(form().getCitationPages().map(page => page.getChargeSection().getStatute().getValue())).toEqual(["DC 1-101", "DC 1-121"]);
        });

        it("does nothing when there are no violations to apply", async () => {
            await service.applyViolations(controllers, [], DemoCitationFormModel);

            expect(form().getCitationPages()).toHaveLength(1);
        });
    });

    describe("getAppliedViolations", () => {
        it("answers the violations the citation already carries, by statute", async () => {
            await service.applyViolations(controllers, [speeding], DemoCitationFormModel);

            expect(service.getAppliedViolations(controllers, [speeding, redLight], DemoCitationFormModel)).toEqual([speeding]);
        });
    });

    describe("the drops", () => {
        const page = () => form().getCitationPages()[0];

        it("fills the violator with a dropped person", () => {
            const dropzone = page().getDropzone(CitationViolatorDropzone).onDrop({ firstName: "Dana", lastName: "Whitfield", address: "1 Elm St", city: "Columbia", zipCode: "29201" });
            const violator = service.applyViolatorDropzone(page(), dropzone).getViolatorSection();

            expect([violator.getFirstName().getValue(), violator.getLastName().getValue(), violator.getZipCode().getValue()]).toEqual(["Dana", "Whitfield", "29201"]);
            expect(dropzone.getFields()[PersonDropzoneFields.firstName]).toBeDefined();
        });

        it("fills the charge with a dropped violation, locking it as a chosen one is", () => {
            const dropzone = page().getDropzone(CitationChargeDropzone).onDrop({ code: "DC-101", description: "Speeding", statute: "DC 1-101", fine: 150 });
            const charge = service.applyChargeDropzone(page(), dropzone).getChargeSection();

            expect(charge.getStatute().getValue()).toBe("DC 1-101");
            expect(charge.getStatute().getIsEnabled()).toBe(false);
            expect(dropzone.getFields()[ViolationDropzoneFields.fine]?.getValue()).toBe(150);
        });

        it("turns a dropped vehicle's make and model names into codes, clearing a name it doesn't know", async () => {
            const findByDescription = vi.fn(async (listId: string, description: string): Promise<IOptionValue | undefined> =>
                description === "Ford" ? { value: "FORD", description: "Ford" } : undefined);
            const lists = new DemoCitationService(fake<ValueListService>(ValueListService, { findByDescription }));

            const dropped = page().getDropzone(CitationVehicleDropzone).onDrop({ make: "Ford", model: "Unknown", year: 2019 });
            const resolved = await lists.resolveVehicleDropzone(dropped);

            expect(resolved.getFields()[VehicleDropzoneFields.make]?.getValue()).toEqual({ value: "FORD", description: "Ford" });
            expect(resolved.getFields()[VehicleDropzoneFields.model]?.getValue()).toEqual({ value: "", description: "" });
        });
    });
});
