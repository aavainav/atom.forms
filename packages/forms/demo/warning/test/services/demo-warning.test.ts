import { describe, expect, it } from "vitest";
import { PersonDropzoneFields, VehicleDropzoneFields } from "@forms/core";

import { WarningPersonDropzone } from "../../src/models/warning-page/dropzones/warning-person-dropzone";
import { WarningVehicleDropzone } from "../../src/models/warning-page/dropzones/warning-vehicle-dropzone";
import { createForm } from "../fixtures/form";
import { createDemoWarningService } from "../fixtures/service";

describe("DemoWarningService", () => {
    const service = createDemoWarningService();
    const page = async () => (await createForm()).getWarningPage();

    describe("the drops", () => {
        it("fills the person with a dropped person", async () => {
            const target = await page();
            const dropzone = target.getDropzone(WarningPersonDropzone).onDrop({ firstName: "Dana", lastName: "Whitfield", address: "1 Elm St", city: "Columbia", zipCode: "29201" });
            const person = service.applyPersonDropzone(target, dropzone).getPersonSection();

            expect([person.getFirstName().getValue(), person.getLastName().getValue(), person.getZipCode().getValue()]).toEqual(["DANA", "WHITFIELD", "29201"]);
            expect(dropzone.getFields()[PersonDropzoneFields.firstName]).toBeDefined();
        });

        it("fills the person's state with a dropped state, looked up by its code or its name", async () => {
            const target = await page();
            const drop = async (state: string) => {
                const resolved = await service.resolvePersonDropzone(target.getDropzone(WarningPersonDropzone).onDrop({ firstName: "Dana", lastName: "Whitfield", state }));
                return service.applyPersonDropzone(target, resolved).getPersonSection().getState().getValue();
            };

            expect(await drop("sc")).toEqual({ value: "SC", description: "SOUTH CAROLINA" });
            expect(await drop("South Carolina")).toEqual({ value: "SC", description: "SOUTH CAROLINA" });
            // one the list doesn't know is cleared rather than carried onto the form
            expect(await drop("Atlantis")).toEqual({ value: "", description: "" });
        });

        it("turns a dropped vehicle's make and model names into codes, clearing a name it doesn't know", async () => {
            const dropped = (await page()).getDropzone(WarningVehicleDropzone).onDrop({ make: "Ford", model: "Unknown", year: 2019 });
            const resolved = await service.resolveVehicleDropzone(dropped);

            expect(resolved.getFields()[VehicleDropzoneFields.make]?.getValue()).toEqual({ value: "FORD", description: "FORD" });
            expect(resolved.getFields()[VehicleDropzoneFields.model]?.getValue()).toEqual({ value: "", description: "" });
        });

        it("fills the vehicle with a resolved drop", async () => {
            const target = await page();
            const resolved = await service.resolveVehicleDropzone(target.getDropzone(WarningVehicleDropzone).onDrop({ make: "Ford", model: "Unknown", year: 2019 }));
            const vehicle = service.applyVehicleDropzone(target, resolved).getVehicleSection();

            expect([vehicle.getMake().getValue(), vehicle.getYear().getValue()]).toEqual([{ value: "FORD", description: "FORD" }, 2019]);
        });
    });
});
