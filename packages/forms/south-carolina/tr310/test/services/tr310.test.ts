import { describe, expect, it } from "vitest";
import { TValueType } from "@forms/core";

import { PersonPagePersonDropzone } from "../../src/models/person-page/dropzones/person-page-person-dropzone";
import { UnitPageOwnerDropzone } from "../../src/models/unit-page/dropzones/unit-page-owner-dropzone";
import { createForm } from "../fixtures/form";
import { createTR310Service } from "../fixtures/mount";

describe("TR310Service", () => {
    const service = createTR310Service();

    describe("a dropped person's state", () => {
        /** The person section's state once a person carrying it is dropped, looked up, and applied. */
        async function dropOnPerson(state: string): Promise<TValueType | undefined> {
            const page = (await createForm()).getPersonPages()[0];
            const resolved = await service.resolvePersonDropzone(page.getDropzone(PersonPagePersonDropzone).onDrop({ firstName: "Dana", lastName: "Whitfield", state }));

            return service.applyPersonDropzone(page, resolved).getPersonSection().getState().getValue();
        }

        /** The owner section's state, the same way. */
        async function dropOnOwner(state: string): Promise<TValueType | undefined> {
            const page = (await createForm()).getUnitPages()[0];
            const resolved = await service.resolvePersonDropzone(page.getDropzone(UnitPageOwnerDropzone).onDrop({ firstName: "Dana", lastName: "Whitfield", state }));

            return service.applyOwnerDropzone(page, resolved).getOwnerSection().getState().getValue();
        }

        it("is looked up by its code, whatever its case", async () => {
            expect(await dropOnPerson("sc")).toEqual({ value: "SC", description: "SOUTH CAROLINA" });
            expect(await dropOnOwner("NC")).toEqual({ value: "NC", description: "NORTH CAROLINA" });
        });

        it("is looked up by its name when it isn't a code", async () => {
            expect(await dropOnPerson("South Carolina")).toEqual({ value: "SC", description: "SOUTH CAROLINA" });
            expect(await dropOnOwner("north carolina")).toEqual({ value: "NC", description: "NORTH CAROLINA" });
        });

        it("is cleared when the list doesn't know it, rather than carried onto the form", async () => {
            expect(await dropOnPerson("Atlantis")).toEqual({ value: "", description: "" });
            expect(await dropOnOwner("Atlantis")).toEqual({ value: "", description: "" });
        });
    });
});
