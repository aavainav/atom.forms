import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { IPrintController, ControllerManager, ControllerManagerContext } from "@forms/core";
import { IValueListService } from "@forms/value-lists";

import DemoWarningForm from "../../src/components/demo-warning-form";
import { DemoWarningFormModel } from "../../src/models/demo-warning-form";
import { IDemoWarningService } from "../../src/services";
import { data } from "../fixtures/data";
import { createForm } from "../fixtures/form";
import { getPageBoxes, getPageFieldIds } from "../fixtures/section";
import { createDemoWarningService, createValueLists } from "../fixtures/service";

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

/** Mounts the whole warning over a real form controller: the form given, or a new one. */
async function mount(form?: DemoWarningFormModel) {
    const controllers = new ControllerManager();
    controllers.loadForm<DemoWarningFormModel>(form ?? await createForm());

    const valueLists = createValueLists();
    const services = createServices(registration => {
        registration.registerInstance(IDemoWarningService, createDemoWarningService(valueLists));
        registration.registerInstance(IValueListService, valueLists);
    });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DemoWarningForm, {}))));
    await settle();

    return { container, controller: controllers.getFormController<DemoWarningFormModel>(), controllers };
}

/** A full warning, whose personal values are each unlike any public one, so one found on paper can only have leaked. */
const createReport = (): Promise<DemoWarningFormModel> => createForm().then(form => form.populate({ data: { ...form.extractData(), ...data } }));

/** The warning's personal values, as each box draws them; its state is a bare code, as the plate state's is, so it is checked by its box alone. */
const personalValues = ["DANA", "WHITFIELD", "1990-05-04", "1 ELM ST", "COLUMBIA", "29201", "ABC 123"];

/** Prints the full warning as the print service does: viewable, then blacked out by the kinds its boxes hold for the public copy, or by nothing for the person's. */
async function print(copy: "public" | "person"): Promise<DemoWarningFormModel> {
    const { controller, controllers } = await mount(await createReport());
    const redacts = copy === "public" ? controller.form.getPersonalInformationKinds() : [];
    const pageNames = controller.form.getChildDefinitions().map(page => page.name);

    act(() => controller.setForm(controller.form.setMode("viewable").redact(redacts)));
    act(() => controllers.getController<IPrintController>(IPrintController).begin({ copyId: copy, copyName: copy === "public" ? "Public copy" : "Person's copy", layout: "top-down", pageNames, printedAt: new Date(2026, 0, 31, 14, 0), redacts }));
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

describe("DemoWarningForm", () => {
    /** Each section follows its own data, so typing in one leaves the rest of the page as it was drawn. */
    it("redraws only the section an edit is made in", async () => {
        const { controller } = await mount();
        const form = controller.form;
        const page = form.getWarningPage();
        const person = page.getPersonSection();
        const drawn = (name: string) => boxRenders.get(name) ?? 0;
        const before = { firstName: drawn(person.getFirstName().name), officer: drawn(page.getOfficerSection().getOfficerName().name), location: drawn(page.getStopSection().getLocation().name) };

        act(() => controller.getPageBinding(form.warningPage, page.id!).getSection(page.personSection).setValue(person.firstName, "Dana"));

        expect(drawn(person.getFirstName().name)).toBeGreaterThan(before.firstName);
        expect(drawn(page.getOfficerSection().getOfficerName().name)).toBe(before.officer);
        expect(drawn(page.getStopSection().getLocation().name)).toBe(before.location);
    });

    it("draws its one page", async () => {
        const { container, controller } = await mount();

        expect(Array.from(container.querySelectorAll(".nav-link")).map(tab => tab.textContent)).toEqual(["Warning Page"]);
        expect(getPageFieldIds(controller.form.getWarningPage()).filter(id => !document.getElementById(id))).toEqual([]);
    });
});

describe("its public copy", () => {
    /** The other copies' check is only as good as its values, so each is shown to reach paper when nothing is blacked out. */
    it("leaves every personal value on the person's copy", async () => {
        await print("person");
        const printed = getPrinted();

        expect(personalValues.filter(value => !printed.includes(value))).toEqual([]);
    });

    it("prints no one's name, date of birth, address or plate, and keeps the stop, reason and officer", async () => {
        await print("public");
        const printed = getPrinted();

        expect(personalValues.filter(value => printed.includes(value))).toEqual([]);
        expect(["W2600001", "MAIN ST AT 1ST AVE", "EXPIRED TAG", "SGT. RIVERA"].filter(value => !printed.includes(value))).toEqual([]);
    });

    it("draws a mark in place of every personal box, and every other box as itself", async () => {
        const form = await print("public");
        const boxes = getPageBoxes(form.getWarningPage());

        expect(boxes.map(box => [box.definition.name, getDrawn(box.field.id!)])).toEqual(boxes.map(box => [box.definition.name, box.definition.personal ? "mark" : "box"]));
    });
});
