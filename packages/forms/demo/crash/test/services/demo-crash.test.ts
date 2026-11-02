import { describe, expect, it } from "vitest";
import { VehicleDropzoneFields } from "@forms/core";

import { PersonPagePersonDropzone } from "../../src/models/person-page/dropzones/person-page-person-dropzone";
import { UnitPageVehicleDropzone } from "../../src/models/unit-page/dropzones/unit-page-vehicle-dropzone";
import { createForm } from "../fixtures/form";
import { createDemoCrashService } from "../fixtures/service";

describe("DemoCrashService", () => {
    const service = createDemoCrashService();

    it("fills the person section with a dropped person", async () => {
        const page = (await createForm()).getPersonPages()[0];
        const dropzone = page.getDropzone(PersonPagePersonDropzone).onDrop({ firstName: "Dana", lastName: "Whitfield", address: "1 Elm St", city: "Columbia", zipCode: "29201" });

        const person = service.applyPersonDropzone(page, dropzone).getPersonSection();

        // in capitals, however a lookup wrote it
        expect([person.getFirstName().getValue(), person.getLastName().getValue(), person.getCity().getValue()]).toEqual(["DANA", "WHITFIELD", "COLUMBIA"]);
    });

    it("fills the person's state with a dropped state, looked up by its code or its name", async () => {
        const page = (await createForm()).getPersonPages()[0];
        const drop = async (state: string) => {
            const resolved = await service.resolvePersonDropzone(page.getDropzone(PersonPagePersonDropzone).onDrop({ firstName: "Dana", lastName: "Whitfield", state }));
            return service.applyPersonDropzone(page, resolved).getPersonSection().getState().getValue();
        };

        expect(await drop("sc")).toEqual({ value: "SC", description: "SOUTH CAROLINA" });
        expect(await drop("South Carolina")).toEqual({ value: "SC", description: "SOUTH CAROLINA" });
        // one the list doesn't know is cleared rather than carried onto the form
        expect(await drop("Atlantis")).toEqual({ value: "", description: "" });
    });

    it("fills the vehicle section with a dropped vehicle", async () => {
        const page = (await createForm()).getUnitPages()[0];
        const dropzone = page.getDropzone(UnitPageVehicleDropzone).onDrop({ make: "Ford", model: "F-150", year: 2019 });

        expect(service.applyVehicleDropzone(page, dropzone).getVehicleSection().getYear().getValue()).toBe(2019);
    });

    it("turns a dropped vehicle's make and model names into codes, clearing a name it doesn't know", async () => {
        const page = (await createForm()).getUnitPages()[0];
        const resolved = await service.resolveVehicleDropzone(page.getDropzone(UnitPageVehicleDropzone).onDrop({ make: "Ford", model: "Unknown", year: 2019 }));

        expect(resolved.getFields()[VehicleDropzoneFields.make]?.getValue()).toEqual({ value: "FORD", description: "FORD" });
        expect(resolved.getFields()[VehicleDropzoneFields.model]?.getValue()).toEqual({ value: "", description: "" });
    });
});
