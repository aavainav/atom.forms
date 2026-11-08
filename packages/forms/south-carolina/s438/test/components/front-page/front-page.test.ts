import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { createServices, mount } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext, FieldDefinition, FieldModel, SectionModel, TValueType } from "@forms/core";

import FrontPage from "../../../src/components/front-page/front-page";
import { FrontPageModel } from "../../../src/models/front-page/front-page";
import { S438FormModel } from "../../../src/models/s438-form";
import { IS438CitationService } from "../../../src/services";
import { createForm } from "../../fixtures/form";
import { getFieldIds } from "../../fixtures/section";
import { createS438CitationService } from "../../fixtures/service";

/** Renders a front page of a real court citation, the first unless told another, bound through a real form controller. */
async function mountPage(index = 0): Promise<FrontPageModel> {
    const controllers = new ControllerManager();
    controllers.loadForm(await createForm());

    const controller = controllers.getFormController<S438FormModel>();

    for (let added = 0; added < index; added++) {
        await controller.addPage(controller.form.frontPage);
    }

    const page = controller.form.getFrontPageCollection().getPages<FrontPageModel>()[index];
    const binding = controller.getPageBinding(controller.form.frontPage, page.id!);
    const services = createServices(registration => registration.registerInstance(IS438CitationService, createS438CitationService()));

    mount(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(FrontPage, { binding }))));

    return page;
}

/** The ids of the fields the front page declares but does not draw yet: race, sex, the vehicle types and the court appearance pair. */
function getNotDrawnIds(page: FrontPageModel): Array<string> {
    const violator = page.getViolatorSection();
    const vehicle = page.getVehicleSection();
    const violation = page.getViolationSection();
    const ids = (section: SectionModel, fields: ReadonlyArray<FieldDefinition<FieldModel<TValueType>>>) => fields.map(field => section.get<FieldModel<TValueType>>(field).id!);

    return [
        ...ids(violator, [violator.race, violator.sex]),
        ...ids(vehicle, [vehicle.auto, vehicle.bicycle, vehicle.combination, vehicle.commercial, vehicle.hazardousMaterials, vehicle.moped, vehicle.motorcycle, vehicle.pedestrian, vehicle.other]),
        ...ids(violation, [violation.courtAppearanceRequiredYes, violation.courtAppearanceRequiredNo])
    ];
}

describe("FrontPage", () => {
    /** The header is printed text, with no fields. */
    it("draws a box for every field on the page, and none yet for those it leaves off", async () => {
        const page = await mountPage();
        const notDrawn = getNotDrawnIds(page);
        const sections = [
            page.violatorSection, page.vehicleSection, page.ownerSection, page.courtSection, page.violationSection,
            page.violationLocationSection, page.arrestingOfficerSection, page.footerSection
        ];
        const ids = sections.flatMap(definition => getFieldIds(page.get(definition), definition));

        expect(ids.filter(id => !notDrawn.includes(id) && !document.getElementById(id))).toEqual([]);
        expect(notDrawn.filter(id => document.getElementById(id))).toEqual([]);
    });

    /** The stop's details are edited on the first page; each page keeps its own charge. */
    it("closes the stop's details on an additional page, leaving its own charge open", async () => {
        const page = await mountPage(1);

        expect(document.getElementById(page.getViolatorSection().getFirstName().id!)).toHaveProperty("disabled", true);
        expect(document.getElementById(page.getViolationSection().getDescription().id!)).toHaveProperty("disabled", false);
    });

    it("leaves the stop's details open on the first page", async () => {
        const page = await mountPage();

        expect(document.getElementById(page.getViolatorSection().getFirstName().id!)).toHaveProperty("disabled", false);
    });
});
