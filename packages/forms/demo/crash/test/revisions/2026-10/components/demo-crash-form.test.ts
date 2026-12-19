import { act, createElement } from "react";
import { describe, expect, it } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { IPrintController, ControllerManager, ControllerManagerContext, PageModel } from "@forms/core";
import { IValueListService } from "@forms/value-lists";

import DemoCrashForm from "../../../../src/revisions/2026-10/components/demo-crash-form";
import { DemoCrashFormModel } from "../../../../src/revisions/2026-10/models/demo-crash-form";
import { IDemoCrashService } from "../../../../src/services";
import { person } from "../../../fixtures/data";
import { getPageBoxes, getPageFieldIds } from "../../../fixtures/section";
import { createDemoCrashService, createValueLists } from "../../../fixtures/service";
import { data } from "../fixtures/data";
import { createForm } from "../fixtures/form";

/** Mounts the whole Rev. 10/2026 report over a real form controller: the form given, or a new one. */
async function mount(form?: DemoCrashFormModel) {
    const controllers = new ControllerManager();
    controllers.loadForm<DemoCrashFormModel>(form ?? await createForm());

    const valueLists = createValueLists();
    const services = createServices(registration => {
        registration.registerInstance(IDemoCrashService, createDemoCrashService(valueLists));
        registration.registerInstance(IValueListService, valueLists);
    });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DemoCrashForm, {}))));
    await settle();

    return {
        controller: controllers.getFormController<DemoCrashFormModel>(),
        controllers,
        /** Shows the page under the tab, and answers which of the pages given is the one drawn. */
        show: async (title: string, pages: ReadonlyArray<PageModel>) => {
            act(() => Array.from(container.querySelectorAll<HTMLElement>(".nav-link")).find(tab => tab.textContent === title)!.click());
            await settle();

            return pages.find(page => getPageFieldIds(page).some(id => document.getElementById(id)));
        },
        tabs: () => Array.from(container.querySelectorAll(".nav-link")).map(tab => tab.textContent)
    };
}

const allPages = (form: DemoCrashFormModel): ReadonlyArray<PageModel> => [form.getCollisionPage(), ...form.getPersonPages(), ...form.getUnitPages(), form.getNarrativePage()];

/** A full report whose personal values are each unlike any public one, so one found on paper can only have leaked: the person's city is moved off the collision's. */
const createReport = (): Promise<DemoCrashFormModel> => createForm().then(form => form.populate({ data: { ...form.extractData(), ...data, persons: [{ ...person, personCity: "LEXINGTON" }] } }));

/** The report's personal values, as each box draws them; its state is a bare code, so it is checked by its box alone. */
const personalValues = ["DANA", "WHITFIELD", "1990-05-04", "1 ELM ST", "LEXINGTON", "29201", "NO APPARENT INJURY", "KAI", "2012-08-19", "POSSIBLE INJURY", "ABC 123", "Unit 1 failed to stop at the light.", "data:image/svg+xml"];

/** Prints every page of the full report as the print service does: viewable, then blacked out by the kinds its boxes hold for the public copy, or by nothing for the whole report. */
async function print(copy: "public" | "whole"): Promise<DemoCrashFormModel> {
    const { controller, controllers } = await mount(await createReport());
    const redacts = copy === "public" ? controller.form.getPersonalInformationKinds() : [];
    const pageNames = controller.form.getChildDefinitions().map(page => page.name);

    act(() => controller.setForm(controller.form.setMode("viewable").redact(redacts)));
    act(() => controllers.getController<IPrintController>(IPrintController).begin({ copyId: copy, copyName: copy === "public" ? "Public copy" : "Crash report", layout: "top-down", pageNames, printedAt: new Date(2026, 0, 31, 14, 0), redacts }));
    await settle();

    return controller.form;
}

/** What the print shows: its markup, and what each box holds, which a box keeps as a property rather than in its markup. */
function getPrinted(): string {
    const controls = Array.from(document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea"));
    return [document.body.innerHTML, ...controls.map(control => control.value)].join("\n");
}

/** How a box is drawn: as itself, as a mark in its place, or not at all. */
function getDrawn(id: string): string {
    if (document.getElementById(id)) {
        return "box";
    }

    return document.querySelector(`[data-field-id="${id}"] .f-field-control__redaction`) ? "mark" : "nothing";
}

describe("DemoCrashForm, Rev. 10/2026", () => {
    it("lays a new report out as the base does: collision, person, unit and narrative", async () => {
        const { controller, show, tabs } = await mount();
        const form = controller.form;

        expect(tabs()).toEqual(["Collision Page", "Person", "Unit", "Narrative Page"]);
        expect(await show("Collision Page", allPages(form))).toBe(form.getCollisionPage());
        expect(await show("Person", allPages(form))).toBe(form.getPersonPages()[0]);
        expect(await show("Unit", allPages(form))).toBe(form.getUnitPages()[0]);
        expect(await show("Narrative Page", allPages(form))).toBe(form.getNarrativePage());
    });
});

describe("its public copy", () => {
    /** The other copies' check is only as good as its values, so each is shown to reach paper when nothing is blacked out. */
    it("leaves every personal value on the whole report, printed the same way", async () => {
        await print("whole");
        const printed = getPrinted();

        expect(personalValues.filter(value => !printed.includes(value))).toEqual([]);
    });

    it("prints no one's name, address, injuries, plate, narrative or diagram", async () => {
        await print("public");
        const printed = getPrinted();

        expect(personalValues.filter(value => printed.includes(value))).toEqual([]);
        expect(["DCR-2026-0001", "COLUMBIA", "MAIN ST AT 1ST AVE", "SGT. RIVERA", "SPEEDING"].filter(value => !printed.includes(value))).toEqual([]);
    });

    /** A mark says something was withheld, which a blank box never held. */
    it("draws a mark in place of every personal box holding something, and a blank one as it is", async () => {
        const form = await print("public");
        const personal = allPages(form).flatMap(page => getPageBoxes(page)).filter(box => box.definition.personal);

        expect(personal.map(box => [box.definition.name, getDrawn(box.field.id!)])).toEqual(personal.map(box => [box.definition.name, box.field.getIsEmpty() ? "box" : "mark"]));
        // the two passenger rows the report leaves blank
        expect(personal.filter(box => box.field.getIsEmpty()).map(box => box.definition.name)).toEqual(["first-name", "last-name", "date-of-birth", "injury-status", "first-name", "last-name", "date-of-birth", "injury-status"]);
    });

    /** A solid block the size of either would print a page of ink. */
    it("outlines the narrative and the diagram rather than blacking them out", async () => {
        const form = await print("public");
        const outlined = (id: string) => !!document.querySelector(`[data-field-id="${id}"] .f-field-control__redaction--outline`);

        expect(getPageBoxes(form.getNarrativePage()).map(box => [box.definition.name, outlined(box.field.id!)])).toEqual([["narrative-text", true], ["diagram-content", true]]);
    });
});
