import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { IPrintController, ControllerManager, ControllerManagerContext, PageModel } from "@forms/core";
import { IValueListService } from "@forms/value-lists";

import TR310Form from "../../src/components/tr310-form";
import { TR310FormModel } from "../../src/models/tr310-form";
import { ITR310Service } from "../../src/services";
import { createForm } from "../fixtures/form";
import { createTR310Service, createValueLists } from "../fixtures/mount";
import { getPageBoxes, getPageFieldIds } from "../fixtures/section";
import { data } from "../fixtures/tr310-data";

/** How many times each text box has been drawn, by its field's name. */
const boxRenders = vi.hoisted(() => new Map<string, number>());

// each text box counted as it is drawn, so a test can tell which sections an edit redrew
vi.mock("@forms/core", async importOriginal => {
    const core = await importOriginal<typeof import("@forms/core")>();
    const FTextField: typeof core.FTextField = props => {
        boxRenders.set(props.field.name, (boxRenders.get(props.field.name) ?? 0) + 1);
        return createElement(core.FTextField, props);
    };

    return { ...core, FTextField };
});

/** Mounts the whole report over a real form controller, its coded boxes drawing on the real lists: the form given, or a new one. */
async function mount(form?: TR310FormModel) {
    const controllers = new ControllerManager();
    controllers.loadForm<TR310FormModel>(form ?? await createForm());

    const valueLists = createValueLists();
    const services = createServices(registration => {
        registration.registerInstance(ITR310Service, createTR310Service(valueLists));
        registration.registerInstance(IValueListService, valueLists);
    });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(TR310Form, {}))));
    await settle();

    const controller = controllers.getFormController<TR310FormModel>();

    return {
        controller,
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

/** Every page of the form, to find which one is drawn. */
const allPages = (form: TR310FormModel): ReadonlyArray<PageModel> => [form.getCollisionPage(), ...form.getPersonPages(), ...form.getUnitPages(), form.getNarrativePage()];

/** A full report, every box and every row filled. */
const createReport = (): Promise<TR310FormModel> => createForm().then(form => form.populate({ data: { ...form.extractData(), ...data } }));

/** The report's personal values, as the fixture writes them and each box draws them; a passenger's or witness's CITY is left out, since the collision's city holds it too. */
const personalValues = [
    "PERSONFIRSTNAME", "PERSONMIDDLENAME", "PERSONLASTNAME", "PERSONPHONENUMBER", "PERSONDATEOFBIRTH", "PERSONADDRESS", "PERSONCITY", "PERSONZIPCODE", "DRIVERLICENSENUMBER",
    "injuryStatus-v", "occupantMedicalFacilityTransport-v", "occupantHeadInjury-v", "ALCOHOLDRUGSBLOODALCOHOLCONTENT", "alcoholDrugsDrugTestResult-v",
    "FIRSTNAME", "MIDDLEINITIAL", "LASTNAME", "ADDRESS", "ZIPCODE", "DATEOFBIRTH", "TELEPHONE", "medicalFacilityTransport-v", "headInjury-v",
    "VEHICLEPLATENUMBER", "VEHICLEIDENTIFICATIONNUMBER", "INSURANCECOMPANY",
    "OWNERFIRSTNAME", "OWNERMIDDLENAME", "OWNERLASTNAME", "OWNERADDRESS", "OWNERCITY", "OWNERZIPCODE", "OWNERDRIVERLICENSENUMBER",
    "narrativeText", "narrativeAmendedOrCorrectedNotes", "diagramContent-image"
];

/** Prints every page of the full report as the print service does: viewable, then blacked out by the kinds its boxes hold for the public copy, or by nothing for all pages. */
async function print(copy: "public" | "all-pages"): Promise<TR310FormModel> {
    const { controller, controllers } = await mount(await createReport());
    const redacts = copy === "public" ? controller.form.getPersonalInformationKinds() : [];
    const pageNames = controller.form.getChildDefinitions().map(page => page.name);

    act(() => controller.setForm(controller.form.setMode("viewable").redact(redacts)));
    act(() => controllers.getController<IPrintController>(IPrintController).begin({ copyId: copy, copyName: copy === "public" ? "Public copy" : "All pages", layout: "top-down", pageNames, printedAt: new Date(2026, 0, 31, 14, 0), redacts }));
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

describe("TR310Form", () => {
    /** Each section follows its own data, so typing in one leaves the rest of the page as it was drawn. */
    it("redraws only the section an edit is made in", async () => {
        const { controller } = await mount();
        const form = controller.form;
        const page = form.getCollisionPage();
        const route = page.getRouteSection();
        const drawn = (name: string) => boxRenders.get(name) ?? 0;
        const before = { routeName: drawn(route.getRouteName().name), officer: drawn(page.getCollisionOfficerSection().getOfficerName().name) };

        act(() => controller.getPageBinding(form.collisionPage, page.id!).getSection(page.routeSection).setValue(route.routeName, "Main Street"));

        expect(drawn(route.getRouteName().name)).toBeGreaterThan(before.routeName);
        expect(drawn(page.getCollisionOfficerSection().getOfficerName().name)).toBe(before.officer);
    });

    it("lays a new report out as collision, person, unit and narrative", async () => {
        const { controller, show, tabs } = await mount();
        const form = controller.form;

        expect(tabs()).toEqual(["Collision Page", "Person Page", "Unit Page", "Narrative Page"]);
        expect(await show("Collision Page", allPages(form))).toBe(form.getCollisionPage());
        expect(await show("Person Page", allPages(form))).toBe(form.getPersonPages()[0]);
        expect(await show("Unit Page", allPages(form))).toBe(form.getUnitPages()[0]);
        expect(await show("Narrative Page", allPages(form))).toBe(form.getNarrativePage());
    });

    /** A person and their unit are added together, and print side by side: each person, then their unit. */
    it("weaves each person page with its unit page", async () => {
        const { controller, show, tabs } = await mount();

        await act(() => controller.addPage(controller.form.personPage));
        const form = controller.form;
        const [firstPerson, secondPerson] = form.getPersonPages();
        const [firstUnit, secondUnit] = form.getUnitPages();

        expect(tabs()).toHaveLength(6);
        expect(await show("Person Page 1", allPages(form))).toBe(firstPerson);
        expect(await show("Unit Page 1", allPages(form))).toBe(firstUnit);
        expect(await show("Person Page 2", allPages(form))).toBe(secondPerson);
        expect(await show("Unit Page 2", allPages(form))).toBe(secondUnit);
    });
});

describe("its public copy", () => {
    /** The other copies' check is only as good as its values, so each is shown to reach paper when nothing is blacked out. */
    it("leaves every personal value on all pages, printed the same way", async () => {
        await print("all-pages");
        const printed = getPrinted();

        expect(personalValues.filter(value => !printed.includes(value))).toEqual([]);
    });

    it("prints no one's name, address, licence, phone, plate, VIN, insurer, injuries, test results, narrative or diagram, and keeps the rest", async () => {
        await print("public");
        const printed = getPrinted();

        expect(personalValues.filter(value => printed.includes(value))).toEqual([]);
        expect(["COLLISIONCITYORTOWN", "COLLISIONOFFICERNAME", "VIOLATIONONECHARGE", "VIOLATIONONETICKETNUMBER", "UNITHEADERFR10NUMBER", "INSURANCETOWEDBY", "PROPERTYDAMAGEDESCRIPTION", "PERSONRACE"].filter(value => !printed.includes(value))).toEqual([]);
    });

    /** Every row of the witnesses, passengers and additional passengers is filled, so each is checked. */
    it("draws a mark in place of every personal box on every page, and every other box as itself", async () => {
        const form = await print("public");
        const boxes = allPages(form).flatMap(page => getPageBoxes(page));

        expect(boxes.map(box => [box.definition.name, getDrawn(box.field.id!)])).toEqual(boxes.map(box => [box.definition.name, box.definition.personal ? "mark" : "box"]));
    });

    /** A solid block the size of any of them would print a page of ink. */
    it("outlines the narrative, its notes and the diagram rather than blacking them out", async () => {
        const form = await print("public");
        const outlined = (id: string) => !!document.querySelector(`[data-field-id="${id}"] .f-field-control__redaction--outline`);

        expect(getPageBoxes(form.getNarrativePage()).filter(box => box.definition.personal === "narrative").map(box => [box.definition.name, outlined(box.field.id!)]))
            .toEqual([["narrative-text", true], ["narrative-amended-or-corrected-notes", true], ["diagram-content", true]]);
    });
});
