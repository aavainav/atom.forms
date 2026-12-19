import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext } from "@forms/core";
import { IValueListService } from "@forms/value-lists";

import OKTrafficForm from "../../src/components/traffic-form";
import { OKTrafficFormModel } from "../../src/models/traffic-form";
import { IOKTrafficService } from "../../src/services";
import { createForm } from "../fixtures/form";
import { createOKTrafficService, createValueLists } from "../fixtures/service";

/** How many times each text box has been drawn, by its field's id. */
const boxRenders = vi.hoisted(() => new Map<string, number>());

// each text box counted as it is drawn, so a test can tell which sections an edit redrew
vi.mock("@forms/core", async importOriginal => {
    const core = await importOriginal<typeof import("@forms/core")>();
    const FTextField: typeof core.FTextField = props => {
        boxRenders.set(props.field.id ?? "", (boxRenders.get(props.field.id ?? "") ?? 0) + 1);
        return createElement(core.FTextField, props);
    };

    return { ...core, FTextField };
});

/** Mounts the whole form over a real form controller holding the form given. */
function mount(form: OKTrafficFormModel) {
    const controllers = new ControllerManager();
    controllers.loadForm(form);

    const valueLists = createValueLists();
    const services = createServices(registration => {
        registration.registerInstance(IOKTrafficService, createOKTrafficService(valueLists));
        registration.registerInstance(IValueListService, valueLists);
    });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(OKTrafficForm))));

    return {
        controller: controllers.getFormController<OKTrafficFormModel>(),
        tabs: () => Array.from(container.querySelectorAll(".nav-link")).map(tab => tab.textContent)
    };
}

describe("OKTrafficForm", () => {
    /** Each section follows its own data, so typing in one leaves the rest of the page as it was drawn. */
    it("redraws only the section an edit is made in", async () => {
        const { controller } = mount(await createForm());
        const form = controller.form;
        const page = form.getComplaintPage();
        const drawn = (id: string | undefined) => boxRenders.get(id ?? "") ?? 0;
        const edited = page.getDefendantSection().getLastName().id;
        const untouched = page.getOfficerSection().getOfficerName().id;
        const before = { edited: drawn(edited), untouched: drawn(untouched) };

        act(() => controller.getPageBinding(form.complaintPage, page.id!).getSection(page.defendantSection).setValue(page.getDefendantSection().lastName, "Edited"));

        expect(drawn(edited)).toBeGreaterThan(before.edited);
        expect(drawn(untouched)).toBe(before.untouched);
    });

    it("lays its pages out as one tab strip, in print order", async () => {
        const { tabs } = mount(await createForm());

        expect(tabs()).toEqual(["Complaint Page","Warrant Page","Supplement Page"]);
    });
});
