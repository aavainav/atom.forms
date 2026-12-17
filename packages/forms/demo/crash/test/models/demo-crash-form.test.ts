import { afterEach, describe, expect, it, vi } from "vitest";
import { crashWorkflow, ControllerManager, FormModel, IActor, IPagePosition, RuleIssueCollection } from "@forms/core";
import { WorkflowService } from "@forms/workflow";

import { DemoCrashMapper } from "../../src/mapping/demo-crash-mapper";
import { DemoCrashFormModel } from "../../src/models/demo-crash-form";
import { DemoCrashFormSchema } from "../../src/models/demo-crash-schema";
import { PassengersSectionModel } from "../../src/models/person-page/passengers-section";
import { createForm } from "../fixtures/form";

const officer: IActor = { id: "officer-1", name: "Officer One" };

/** Each person page's Person # and Unit #, in page order. */
const persons = (form: DemoCrashFormModel) => form.getPersonPages().map(page => [page.getPersonHeaderSection().getPersonNumber().getValue(), page.getPersonHeaderSection().getUnitNumber().getValue()]);

/** Each unit page's Unit #, in page order. */
const units = (form: DemoCrashFormModel) => form.getUnitPages().map(page => page.getUnitHeaderSection().getUnitNumber().getValue());

describe("DemoCrashFormModel", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it("opens a new report with one person linked to one unit, numbered Person 1 in Unit 1", async () => {
        const form = await createForm();

        expect(form.getLinkedPages(form.pageLinks[0], form.getPersonPages()[0])).toEqual([form.getUnitPages()[0]]);
        expect(persons(form)).toEqual([["1", "1"]]);
        expect(units(form)).toEqual(["1"]);
    });

    it("titles each section, which heads its step in the wizard layout", () => {
        const schema = FormModel.getSchema<DemoCrashFormSchema>(DemoCrashFormModel);
        const sections = [schema.headerSection, schema.collisionSection, schema.conditionsSection, schema.officerSection, schema.personHeaderSection, schema.personSection,
            schema.passengersSection, schema.unitHeaderSection, schema.vehicleSection, schema.narrativeSection, schema.diagramSection];

        expect(sections.map(section => section.title)).toEqual(["Report", "Collision", "Conditions", "Officer", "Person Number", "Person", "Passengers", "Unit Number", "Vehicle", "Narrative", "Diagram"]);
    });

    /** Printing offers a public copy only of a form whose boxes say what they hold, which this edition's never do. */
    it("tags no box as personal information, so it prints as the crash report alone", async () => {
        const form = await createForm();

        expect(form.getPersonalInformationKinds()).toEqual([]);
        expect(form.printCopies.map(copy => copy.id)).toEqual(["report"]);
    });

    /** The clock is pinned, so a run crossing midnight compares against the day the form was stamped. */
    it("stamps today's date on the collision and closes it, and the time, which stays open", async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 5, 15, 9, 30));
        const collision = (await createForm()).getCollisionPage().getCollisionSection();

        expect(collision.getDate().getValue()).toBe("2026-06-15");
        expect(collision.getDate().getIsEnabled()).toBe(false);
        expect(collision.getTime().getValue()).toBe("0930");
        expect(collision.getTime().getIsEnabled()).toBe(true);
    });

    it("answers the header's report number as its report number, once the host has dealt it", async () => {
        const form = await createForm();

        expect(form.getReportNumber()).toBeUndefined();
        expect((await form.mapper.populate(form, { data: { headerReportNumber: "DCR-2026-0042" } })).getReportNumber()).toBe("DCR-2026-0042");
    });

    it("asks the host for a new report's report number", async () => {
        const asked: Array<IPagePosition> = [];
        const form = await (await createForm()).assignNumbers(async page => {
            asked.push(page);
            return "2600001";
        });

        expect(asked).toEqual([{ page: "collision-page", pageOrdinal: 0 }]);
        expect(form.getReportNumber()).toBe("2600001");
    });

    it("calls it a crash report number", async () => {
        expect((await createForm()).getReportNumberTerm()).toBe("crash report number");
    });

    describe("ensurePageCount", () => {
        it("adds the pages a definition is short of, each one initialized", async () => {
            const form = await createForm();
            const unitIds = (await form.ensurePageCount(form.unitPage, 3)).getUnitPages().map(page => page.getUnitHeaderSection().getUnitId().getValue());

            expect(unitIds).toHaveLength(3);
            // a unit page stamps its own id as it initializes, so every added page carries one of its own
            expect(new Set(unitIds).size).toBe(3);
        });

        /** A person keeps one id for good, which a citation written for them names. */
        it("stamps each added person page with an id of its own, which a save and reload keeps", async () => {
            const form = await createForm();
            const personIds = (await form.ensurePageCount(form.personPage, 3)).getPersonPages().map(page => page.getPersonHeaderSection().getPersonId().getValue());

            expect(new Set(personIds).size).toBe(3);

            const reloaded = await (await createForm()).populate({ data: form.extractData() });
            expect(reloaded.getPersonPages()[0].getPersonHeaderSection().getPersonId().getValue()).toBe(personIds[0]);
        });

        it("hands back the form as it was when it already has enough pages", async () => {
            const form = await createForm();

            expect(await form.ensurePageCount(form.unitPage, 1)).toBe(form);
        });
    });

    describe("mapPages", () => {
        it("maps every page of the definition, telling each its index", async () => {
            const form = await createForm();
            const indexes: Array<number> = [];

            (await form.ensurePageCount(form.unitPage, 2)).mapPages(form.unitPage, (page, index) => {
                indexes.push(index);
                return page;
            });

            expect(indexes).toEqual([0, 1]);
        });

        it("hands back the form as it was when no page changed", async () => {
            const form = await createForm();

            expect(form.mapPages(form.unitPage, page => page)).toBe(form);
        });
    });

    it("titles its repeating pages, which name the wizard's list and its entries", () => {
        const schema = FormModel.getSchema<DemoCrashFormSchema>(DemoCrashFormModel);

        expect([schema.personPage.title, schema.unitPage.title]).toEqual(["Person", "Unit"]);
    });

    it("names a passenger row, which the wizard numbers in its switcher", () => {
        expect(FormModel.getSchema<DemoCrashFormSchema>(DemoCrashFormModel).passengersSection.itemTitle).toBe("Passenger");
    });

    it("takes up to three people and units, added together, and no more", async () => {
        const controller = new ControllerManager().loadForm(await createForm());

        await controller.addPage(controller.form.personPage);
        await controller.addPage(controller.form.personPage);

        expect(controller.form.getAddPageBlocker(controller.form.personPage)).toBe("atLimit");
        expect(controller.form.getAddPageBlocker(controller.form.unitPage)).toBe("atLimit");
        await expect(controller.addPage(controller.form.personPage)).rejects.toMatchObject({ blocker: "atLimit" });
        expect(units(controller.form)).toHaveLength(3);
    });

    describe("numbering", () => {
        it("numbers a pair as it is added", async () => {
            const controller = new ControllerManager().loadForm(await createForm());

            await controller.addPage(controller.form.personPage);

            expect(persons(controller.form)).toEqual([["1", "1"], ["2", "2"]]);
            expect(units(controller.form)).toEqual(["1", "2"]);
        });

        /** Passengers are people too: numbered after their own person, in that person's unit, moving the next person up. Populating through the form numbers it, as the report editor does. */
        it("numbers a filled passenger row after its person, and the next person after them", async () => {
            const blank = await createForm();
            const form = await blank.populate({ data: {
                ...blank.extractData(),
                persons: [{ personHeaderUnitId: "unit-a", passengers: [{ lastName: "Whitfield" }] }, { personHeaderUnitId: "unit-b" }],
                units: [{ unitHeaderUnitId: "unit-a" }, { unitHeaderUnitId: "unit-b" }]
            } });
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

        // in capitals, as the boxes keep them
        expect(crash.locationStreet).toBe("MAIN ST AT 1ST AVE");
        expect(crash.units.map(entry => [entry.unitId, entry.driverFirstName])).toEqual([["1", "DANA"]]);
    });
});

describe("its names for dictation", () => {
    const schema = FormModel.getSchema<DemoCrashFormSchema>(DemoCrashFormModel);

    it("names the passenger rows, so a passenger's box is picked from the person's of the same label", () => {
        expect(schema.passengersSection.dictationName).toBe("passenger");
    });

    it("knows the plate, report number and badge by names easier to say", () => {
        expect(schema.vehicleFields.vehiclePlate.dictationNames).toEqual(["plate", "tag"]);
        expect(schema.headerFields.headerReportNumber.dictationNames).toEqual(["report"]);
        expect(schema.officerFields.officerBadgeNumber.dictationNames).toEqual(["badge"]);
    });
});
