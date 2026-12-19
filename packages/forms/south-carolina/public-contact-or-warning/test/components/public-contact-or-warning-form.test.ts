import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext } from "@forms/core";
import { IValueListService } from "@forms/value-lists";

import PublicContactOrWarningForm from "../../src/components/public-contact-or-warning-form";
import { PublicContactOrWarningFormModel } from "../../src/models/public-contact-or-warning-form";
import { RecordPageModel } from "../../src/models/record-page/record-page";
import { IPublicContactOrWarningService } from "../../src/services";
import { createForm } from "../fixtures/form";
import { createPublicContactOrWarningService, createValueLists } from "../fixtures/service";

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

/** Mounts the whole report over a real form controller. */
async function mount() {
    const controllers = new ControllerManager();
    controllers.loadForm(await createForm());

    const valueLists = createValueLists();
    const services = createServices(registration => {
        registration.registerInstance(IPublicContactOrWarningService, createPublicContactOrWarningService(valueLists));
        registration.registerInstance(IValueListService, valueLists);
    });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(PublicContactOrWarningForm, {}))));
    await settle();

    const controller = controllers.getFormController<PublicContactOrWarningFormModel>();

    return {
        controller,
        page: controller.form.getRecordPageCollection().getFirstPage<RecordPageModel>(),
        tabs: () => Array.from(container.querySelectorAll(".nav-link")).map(tab => tab.textContent)
    };
}

describe("PublicContactOrWarningForm", () => {
    it("lays the report out as its one record page", async () => {
        const { page, tabs } = await mount();

        expect(tabs()).toEqual(["Record Page"]);
        expect(document.getElementById(page.getPersonSection().getFirstName().id!)).not.toBeNull();
    });

    /** Each section follows its own data, so typing in one leaves the rest of the page as it was drawn. */
    it("redraws only the section an edit is made in", async () => {
        const { controller, page } = await mount();
        const person = page.getPersonSection();
        const drawn = (name: string) => boxRenders.get(name) ?? 0;
        const before = { firstName: drawn(person.getFirstName().name), officer: drawn(page.getOfficerSection().getIssuedBy().name) };

        act(() => controller.getPageBinding(controller.form.recordPage, page.id!).getSection(page.personSection).setValue(person.firstName, "Dana"));

        expect(drawn(person.getFirstName().name)).toBeGreaterThan(before.firstName);
        expect(drawn(page.getOfficerSection().getIssuedBy().name)).toBe(before.officer);
    });
});
