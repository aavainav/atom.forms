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

/** Renders the front page of a real court citation, bound through a real form controller. */
async function mountPage(): Promise<FrontPageModel> {
    const controllers = new ControllerManager();
    controllers.loadForm(await createForm());

    const controller = controllers.getFormController<S438FormModel>();
    const page = controller.form.getFrontPageCollection().getFirstPage<FrontPageModel>();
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
});
