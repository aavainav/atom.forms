import { describe, expect, it } from "vitest";
import { crashWorkflow, formatIsoDate, ControllerManager, IActor, RuleIssueCollection } from "@forms/core";
import { WorkflowService } from "@forms/workflow";

import { DemoCrashMapper } from "../../src/mapping/demo-crash-mapper";
import { DemoCrashFormModel } from "../../src/models/demo-crash-form";
import { PassengersSectionModel } from "../../src/models/person-page/passengers-section";
import { createForm } from "../fixtures/form";

const officer: IActor = { id: "officer-1", name: "Officer One" };

/** Each person page's Person # and Unit #, in page order. */
const persons = (form: DemoCrashFormModel) => form.getPersonPages().map(page => [page.getPersonHeaderSection().getPersonNumber().getValue(), page.getPersonHeaderSection().getUnitNumber().getValue()]);

/** Each unit page's Unit #, in page order. */
const units = (form: DemoCrashFormModel) => form.getUnitPages().map(page => page.getUnitHeaderSection().getUnitNumber().getValue());

describe("DemoCrashFormModel", () => {
    it("opens a new report with one person linked to one unit, numbered Person 1 in Unit 1", async () => {
        const form = await createForm();

        expect(form.getLinkedPages(form.pageLinks[0], form.getPersonPages()[0])).toEqual([form.getUnitPages()[0]]);
        expect(persons(form)).toEqual([["1", "1"]]);
        expect(units(form)).toEqual(["1"]);
    });

    it("stamps today's date on the collision and closes it, and the time, which stays open", async () => {
        const collision = (await createForm()).getCollisionPage().getCollisionSection();

        expect(collision.getDate().getValue()).toBe(formatIsoDate(new Date()));
        expect(collision.getDate().getIsEnabled()).toBe(false);
        expect(collision.getTime().getIsEnabled()).toBe(true);
    });

    describe("numbering", () => {
        it("numbers a pair as it is added", async () => {
            const controller = new ControllerManager().loadForm(await createForm());

            await controller.addPage(controller.form.personPage);

            expect(persons(controller.form)).toEqual([["1", "1"], ["2", "2"]]);
            expect(units(controller.form)).toEqual(["1", "2"]);
        });

        /** Passengers are people too: numbered after their own person, in that person's unit, moving the next person up. Populating through the form numbers it, as the viewer does. */
        it("numbers a filled passenger row after its person, and the next person after them", async () => {
            const blank = await createForm();
            const form = await blank.populate({ data: {
                ...blank.extractData(),
                persons: [{ personHeaderUnitId: "unit-a", passengers: [{ lastName: "Whitfield" }] }, { personHeaderUnitId: "unit-b" }],
                units: [{ unitHeaderUnitId: "unit-a" }, { unitHeaderUnitId: "unit-b" }]
            } }) as DemoCrashFormModel;
            const [row] = form.getPersonPages()[0].getPassengersSection().getSections<PassengersSectionModel>();

            expect([row.getPersonNumber().getValue(), row.getUnitNumber().getValue()]).toEqual(["2", "1"]);
            expect(persons(form)).toEqual([["1", "1"], ["3", "2"]]);
        });

        it("hands back the same form when nothing has moved", async () => {
            const form = await createForm();

            expect(form.numberPages()).toBe(form);
        });
    });

    describe("its workflow", () => {
        const service = new WorkflowService();

        it("is the crash workflow", async () => {
            expect((await createForm()).workflow).toBe(crashWorkflow);
        });

        it("closes the report once it is submitted for review", async () => {
            const submitted: DemoCrashFormModel = service.transition(await createForm(), "submit", officer, { issues: new RuleIssueCollection(), role: "author" });

            expect(submitted.status).toBe("inReview");
            expect(submitted.mode).toBe("viewable");
        });
    });

    it("summarizes the collision and its units for the common crash export", async () => {
        const form = await new DemoCrashMapper().populate(await createForm(), { data: {
            collisionLocation: "Main St at 1st Ave",
            persons: [{ personFirstName: "Dana" }]
        } });

        const crash = form.getCrashData();

        expect(crash.locationStreet).toBe("Main St at 1st Ave");
        expect(crash.units.map(entry => [entry.unitId, entry.driverFirstName])).toEqual([["1", "Dana"]]);
    });
});
