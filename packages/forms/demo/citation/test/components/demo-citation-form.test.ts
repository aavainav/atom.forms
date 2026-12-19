import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { IPrintController, ControllerManager, ControllerManagerContext, PageModel } from "@forms/core";
import { IValueListService } from "@forms/value-lists";

import DemoCitationForm from "../../src/components/demo-citation-form";
import { DemoCitationFormModel } from "../../src/models/demo-citation-form";
import { IDemoCitationService } from "../../src/services";
import { data } from "../fixtures/data";
import { createForm } from "../fixtures/form";
import { getPageBoxes, getPageFieldIds } from "../fixtures/section";
import { createDemoCitationService, createValueLists } from "../fixtures/service";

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

/** Mounts the whole citation over a real form controller: the form given, or a new one. */
async function mount(form?: DemoCitationFormModel) {
    const controllers = new ControllerManager();
    controllers.loadForm<DemoCitationFormModel>(form ?? await createForm());

    const valueLists = createValueLists();
    const services = createServices(registration => {
        registration.registerInstance(IDemoCitationService, createDemoCitationService(valueLists));
        registration.registerInstance(IValueListService, valueLists);
    });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DemoCitationForm, {}))));
    await settle();

    return {
        controller: controllers.getFormController<DemoCitationFormModel>(),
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

const allPages = (form: DemoCitationFormModel): ReadonlyArray<PageModel> => [...form.getCitationPages(), form.getNoticePage()];

/** A full citation of two violations, whose personal values are each unlike any public one, so one found on paper can only have leaked. */
const createReport = (): Promise<DemoCitationFormModel> => createForm().then(form => form.populate({ data: { ...form.extractData(), ...data } }));

/** The citation's personal values, as each box draws them; its state is a bare code, as the plate state's is, so it is checked by its box alone. */
const personalValues = ["DANA", "WHITFIELD", "1990-05-04", "1 ELM ST", "COLUMBIA", "29201", "ABC 123"];

/** Prints every page of the full citation as the print service does: viewable, then blacked out by the kinds its boxes hold for the public copy, or by nothing for the violator's. */
async function print(copy: "public" | "violator"): Promise<DemoCitationFormModel> {
    const { controller, controllers } = await mount(await createReport());
    const redacts = copy === "public" ? controller.form.getPersonalInformationKinds() : [];
    const pageNames = controller.form.getChildDefinitions().map(page => page.name);

    act(() => controller.setForm(controller.form.setMode("viewable").redact(redacts)));
    act(() => controllers.getController<IPrintController>(IPrintController).begin({ copyId: copy, copyName: copy === "public" ? "Public copy" : "Violator copy", layout: "top-down", pageNames, printedAt: new Date(2026, 0, 31, 14, 0), redacts }));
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

describe("DemoCitationForm", () => {
    /** Each section follows its own data, so typing in one leaves the rest of the page as it was drawn. */
    it("redraws only the section an edit is made in", async () => {
        const { controller } = await mount();
        const form = controller.form;
        const page = form.getCitationPages()[0];
        const violator = page.getViolatorSection();
        const drawn = (name: string) => boxRenders.get(name) ?? 0;
        const before = { firstName: drawn(violator.getFirstName().name), officer: drawn(page.getOfficerSection().getOfficerName().name), location: drawn(page.getChargeSection().getLocation().name) };

        act(() => controller.getPageBinding(form.citationPage, page.id!).getSection(page.violatorSection).setValue(violator.firstName, "Dana"));

        expect(drawn(violator.getFirstName().name)).toBeGreaterThan(before.firstName);
        expect(drawn(page.getOfficerSection().getOfficerName().name)).toBe(before.officer);
        expect(drawn(page.getChargeSection().getLocation().name)).toBe(before.location);
    });

    it("lays a new citation out as one citation page, then the notice", async () => {
        const { controller, show, tabs } = await mount();
        const form = controller.form;

        expect(tabs()).toEqual(["Citation Page", "Notice Page"]);
        expect(await show("Citation Page", allPages(form))).toBe(form.getCitationPages()[0]);
        expect(await show("Notice Page", allPages(form))).toBe(form.getNoticePage());
    });

    /** Each violation is a citation page of its own, ahead of the notice. */
    it("puts a citation page added for another violation before the notice", async () => {
        const { controller, show, tabs } = await mount();

        await act(() => controller.addPage(controller.form.citationPage));
        const form = controller.form;

        expect(tabs()).toEqual(["Citation Page 1", "Citation Page 2", "Notice Page"]);
        expect(await show("Citation Page 2", allPages(form))).toBe(form.getCitationPages()[1]);
        expect(await show("Notice Page", allPages(form))).toBe(form.getNoticePage());
    });
});

describe("its public copy", () => {
    /** The other copies' check is only as good as its values, so each is shown to reach paper when nothing is blacked out. */
    it("leaves every personal value on the violator's copy", async () => {
        await print("violator");
        const printed = getPrinted();

        expect(personalValues.filter(value => !printed.includes(value))).toEqual([]);
    });

    it("prints no one's name, date of birth, address or plate, and keeps the charges, officer and court", async () => {
        await print("public");
        const printed = getPrinted();

        expect(personalValues.filter(value => printed.includes(value))).toEqual([]);
        expect(["DC-2026-0001", "DC-2026-0002", "MAIN ST AT 1ST AVE", "SPEEDING", "SGT. RIVERA", "DEMO MUNICIPAL COURT"].filter(value => !printed.includes(value))).toEqual([]);
    });

    /** The violator is shared, so it is withheld on every violation's page, not only the first. */
    it("draws a mark in place of every personal box on every page, and every other box as itself", async () => {
        const form = await print("public");
        const boxes = allPages(form).flatMap(page => getPageBoxes(page));

        expect(form.getCitationPages()).toHaveLength(2);
        expect(boxes.map(box => [box.definition.name, getDrawn(box.field.id!)])).toEqual(boxes.map(box => [box.definition.name, box.definition.personal ? "mark" : "box"]));
    });
});
