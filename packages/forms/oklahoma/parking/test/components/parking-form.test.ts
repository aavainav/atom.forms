import { act, ComponentPropsWithoutRef, createElement, forwardRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { fakeServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { IFieldInputComponent, ControllerManager, ControllerManagerContext } from "@forms/core";

import OKParkingForm from "../../src/components/parking-form";
import { OKParkingFormModel } from "../../src/models/parking-form";
import { IOKParkingService } from "../../src/services";
import { createForm } from "../fixtures/form";
import { createService } from "../fixtures/section";

/** How many times each box has been drawn, by its field's id. */
const boxRenders = vi.hoisted(() => new Map<string, number>());

// each box counted as it is drawn, so a test can tell which sections an edit redrew
vi.mock("@forms/core", async importOriginal => {
    const core = await importOriginal<typeof import("@forms/core")>();
    const FFieldInput = forwardRef<IFieldInputComponent, ComponentPropsWithoutRef<typeof core.FFieldInput>>(function CountedFieldInput(props, ref) {
        boxRenders.set(props.id ?? "", (boxRenders.get(props.id ?? "") ?? 0) + 1);
        return createElement(core.FFieldInput, { ...props, ref });
    });

    return { ...core, FFieldInput };
});

/** Mounts the whole form over a real form controller holding the form given. */
function mount(form: OKParkingFormModel) {
    const controllers = new ControllerManager();
    controllers.loadForm(form);

    const services = fakeServices([[IOKParkingService, createService()]]);
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(OKParkingForm))));

    return {
        controller: controllers.getFormController<OKParkingFormModel>(),
        tabs: () => Array.from(container.querySelectorAll(".nav-link")).map(tab => tab.textContent)
    };
}

describe("OKParkingForm", () => {
    /** Each section follows its own data, so typing in one leaves the rest of the page as it was drawn. */
    it("redraws only the section an edit is made in", async () => {
        const { controller } = mount(await createForm());
        const form = controller.form;
        const page = form.getCitationPage();
        const drawn = (id: string | undefined) => boxRenders.get(id ?? "") ?? 0;
        const edited = page.getVehicleSection().getLicenseNumber().id;
        const untouched = page.getOfficerSection().getCommissionNumber().id;
        const before = { edited: drawn(edited), untouched: drawn(untouched) };

        act(() => controller.getPageBinding(form.citationPage, page.id!).getSection(page.vehicleSection).setValue(page.getVehicleSection().licenseNumber, "Edited"));

        expect(drawn(edited)).toBeGreaterThan(before.edited);
        expect(drawn(untouched)).toBe(before.untouched);
    });

    it("lays its pages out as one tab strip, in print order", async () => {
        const { tabs } = mount(await createForm());

        expect(tabs()).toEqual(["Page 1","Page 2","Page 3"]);
    });
});
