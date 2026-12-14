import { describe, expect, it } from "vitest";

import { DemoCrashFormBase } from "../../../../src/models/demo-crash-form-base";
import { DemoCrashFormModel } from "../../../../src/revisions/2026-10/models/demo-crash-form";
import { DemoCrashValueListId } from "../../../../src/revisions/2026-10/value-lists";
import { createForm as createBaseForm } from "../../../fixtures/form";
import { data } from "../fixtures/data";
import { createForm, schema as revisionSchema } from "../fixtures/form";

/** The names of the fields the edition's vehicle section defines. */
const vehicleFields = (form: DemoCrashFormBase<object>) => form.getUnitPages()[0].vehicleSection.children.map(field => field.name);

describe("DemoCrashFormModel, Rev. 10/2026", () => {
    it("is version 2026-10, brought forward from 2024-07 by one step", async () => {
        const form = await createForm();

        expect(form.version).toBe("2026-10");
        expect(form.migrations.map(step => `${step.from} -> ${step.to}`)).toEqual(["2024-07 -> 2026-10"]);
    });

    it("titles its repeating pages as the base does", () => {
        expect([revisionSchema.personPage.title, revisionSchema.unitPage.title]).toEqual(["Person", "Unit"]);
        expect(revisionSchema.passengersSection.itemTitle).toBe("Passenger");
    });

    it("titles each section as the base does, which heads its step in the wizard layout", () => {
        const sections = [revisionSchema.headerSection, revisionSchema.collisionSection, revisionSchema.conditionsSection, revisionSchema.officerSection, revisionSchema.personHeaderSection,
            revisionSchema.personSection, revisionSchema.passengersSection, revisionSchema.unitHeaderSection, revisionSchema.vehicleSection, revisionSchema.narrativeSection, revisionSchema.diagramSection];

        expect(sections.map(section => section.title)).toEqual(["Report", "Collision", "Conditions", "Officer", "Person Number", "Person", "Passengers", "Unit Number", "Vehicle", "Narrative", "Diagram"]);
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

    it("offers a public copy of every page beside the crash report, blacking out every kind of personal information", async () => {
        const copies = (await createForm()).printCopies;
        const [report, publicCopy] = copies;

        expect(copies.map(copy => copy.id)).toEqual(["report", "public"]);
        expect(publicCopy.pages).toEqual(report.pages);
        expect(publicCopy.redacts).toEqual(["address", "insurance", "medical", "narrative", "person", "vehicle"]);
    });

    it("opens with the base's layout and stamps, as an edition takes them from the base", async () => {
        const form = await createForm();

        expect(form.getPersonPages()).toHaveLength(1);
        expect(form.getUnitPages()).toHaveLength(1);
        expect(form.getCollisionPage().getCollisionSection().getDate().getIsEnabled()).toBe(false);
    });
});

describe("its citation prefill", () => {
    /** The edition's vehicle has no plate state, so a citation written from it is handed the rest of the vehicle. */
    it("carries the vehicle's year, make, model and plate, and no plate state", async () => {
        const report = await new DemoCrashFormModel({ id: "crash-1", revision: 1 }).initialize().then(form => form.populate({ data: { ...form.extractData(), ...data } }));

        expect(report.getPrefill("person-a")?.vehicle).toEqual({
            make: { value: "FORD", description: "Ford" },
            model: { value: "F150", description: "F-150" },
            plate: "ABC 123",
            year: 2019
        });
    });

    /** The edition keeps the base's violation rows, so its people's charges go to a citation as the base's do. */
    it("carries the charges on the person's unit", async () => {
        const report = await new DemoCrashFormModel({ id: "crash-1", revision: 1 }).initialize().then(form => form.populate({ data: { ...form.extractData(), ...data } }));

        expect(report.getPrefill("person-a")?.violations).toEqual([{ description: "SPEEDING", statute: "DC 1-101" }]);
    });
});

describe("its names for dictation", () => {
    const schema = revisionSchema;

    it("names the passenger rows, so a passenger's box is picked from the person's of the same label", () => {
        expect(schema.passengersSection.dictationName).toBe("passenger");
    });

    it("knows the plate, report number and badge by names easier to say", () => {
        expect(schema.vehicleFields.vehiclePlate.dictationNames).toEqual(["plate", "tag"]);
        expect(schema.headerFields.headerReportNumber.dictationNames).toEqual(["report"]);
        expect(schema.officerFields.officerBadgeNumber.dictationNames).toEqual(["badge"]);
    });
});
