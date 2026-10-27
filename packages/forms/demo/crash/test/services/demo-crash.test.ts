import { describe, expect, it, vi } from "vitest";
import { fake } from "@common/testing";
import { IOptionValue, VehicleDropzoneFields } from "@forms/core";
import { IValueListService, ValueListService } from "@forms/value-lists";

import { PersonPagePersonDropzone } from "../../src/models/person-page/dropzones/person-page-person-dropzone";
import { UnitPageVehicleDropzone } from "../../src/models/unit-page/dropzones/unit-page-vehicle-dropzone";
import { DemoCrashService } from "../../src/services/demo-crash";
import { createForm } from "../fixtures/form";

describe("DemoCrashService", () => {
    // the drops never touch the value list service
    const service = new DemoCrashService({} as IValueListService);

    it("fills the person section with a dropped person", async () => {
        const page = (await createForm()).getPersonPages()[0];
        const dropzone = page.getDropzone(PersonPagePersonDropzone).onDrop({ firstName: "Dana", lastName: "Whitfield", address: "1 Elm St", city: "Columbia", zipCode: "29201" });

        const person = service.applyPersonDropzone(page, dropzone).getPersonSection();

        expect([person.getFirstName().getValue(), person.getLastName().getValue(), person.getCity().getValue()]).toEqual(["Dana", "Whitfield", "Columbia"]);
    });

    it("fills the vehicle section with a dropped vehicle", async () => {
        const page = (await createForm()).getUnitPages()[0];
        const dropzone = page.getDropzone(UnitPageVehicleDropzone).onDrop({ make: "Ford", model: "F-150", year: 2019 });

        expect(service.applyVehicleDropzone(page, dropzone).getVehicleSection().getYear().getValue()).toBe(2019);
    });

    it("turns a dropped vehicle's make and model names into codes, clearing a name it doesn't know", async () => {
        const findByDescription = vi.fn(async (listId: string, description: string): Promise<IOptionValue | undefined> =>
            description === "Ford" ? { value: "FORD", description: "Ford" } : undefined);
        const lists = new DemoCrashService(fake<ValueListService>(ValueListService, { findByDescription }));

        const page = (await createForm()).getUnitPages()[0];
        const resolved = await lists.resolveVehicleDropzone(page.getDropzone(UnitPageVehicleDropzone).onDrop({ make: "Ford", model: "Unknown", year: 2019 }));

        expect(resolved.getFields()[VehicleDropzoneFields.make]?.getValue()).toEqual({ value: "FORD", description: "Ford" });
        expect(resolved.getFields()[VehicleDropzoneFields.model]?.getValue()).toEqual({ value: "", description: "" });
    });
});
