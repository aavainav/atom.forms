import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { IActor, IPrintController, ControllerManager, ControllerManagerContext, FormMode, FormModel } from "@forms/core";
import { IReviewComment, IReviewController } from "@forms/feature-review";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { IModalService, ModalService } from "@forms/workbench";
import { WorkflowService } from "@forms/workflow";

import { ReportEditorOptions } from "../../src/components/report-editor-options";
import { IFeatureService, IReportEditorOption, IReportEditorOptionProps, IReportEditorService, FeatureService, ReportEditorOptionGroup, ReportEditorService } from "../../src/services";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";

const rivera: IActor = { id: "4471", name: "Sgt. Rivera" };

/** A form in the given mode, which is all the bar reads. */
function formIn(mode: FormMode = "editable"): FormModel<any> {
    return fakeForm({ mode, type: "none", extractData: () => ({ name: "Fake Form", status: "draft", type: "none", version: "1.0" }) });
}

/** The real service, holding the given options as the module registers them, each as a feature of its own; with no rules or canShow, each is offered. */
function serviceOffering(options: ReadonlyArray<IReportEditorOption>): FeatureService {
    const service = new FeatureService();
    options.forEach(option => service.registerFeature({ id: option.id, options: [option] }));

    return service;
}

/** An option whose component renders nothing but its own id, so a mount can be checked for which options showed up, and in what order. */
function fakeOption(id: string, group: ReportEditorOptionGroup = "report"): IReportEditorOption {
    return {
        id,
        title: id,
        group,
        Component: (): React.JSX.Element => createElement("span", { "data-testid": id }, id)
    };
}

/** Mounts the bar over a fake form, against the real service holding the given options, for the user given, if any. */
function mount(options: ReadonlyArray<IReportEditorOption>, user?: IActor) {
    const controllers = new ControllerManager();
    controllers.loadForm(formIn());

    const services = createServices(registration => {
        registration.registerInstance(IFeatureService, serviceOffering(options));
        registration.registerInstance(IModalService, new ModalService());
        registration.registerInstance(IReportEditorService, new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService()));
    });

    const { container } = mountElement(createElement(
        ServicesContext.Provider,
        { value: services },
        createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(ReportEditorOptions, { catalogItem: fakeCatalogItem(), onError: vi.fn(), onSuccess: vi.fn(), user }))
    ));

    return { container, controllers };
}

describe("ReportEditorOptions", () => {
    it("renders every option the service offers, in the order it gives them", () => {
        const { container } = mount([fakeOption("a"), fakeOption("b")]);

        const ids = Array.from(container.querySelectorAll("[data-testid]")).map(element => element.getAttribute("data-testid"));
        expect(ids).toEqual(["a", "b"]);
    });

    it("renders nothing when the service offers no options", () => {
        const { container } = mount([]);

        expect(container.querySelector("#report-editor-options")!.children).toHaveLength(0);
    });

    it("sits in the toolbar's options row", () => {
        expect(mount([fakeOption("a")]).container.querySelector("#report-editor-options")!.className).toBe("f-toolbar__group");
    });

    it("puts a divider between groups, and none inside one or at either end", () => {
        const { container } = mount([fakeOption("a", "checks"), fakeOption("b", "checks"), fakeOption("c", "display")]);

        const row = Array.from(container.querySelector("#report-editor-options")!.children)
            .map(child => child.getAttribute("data-testid") ?? (child.className === "f-toolbar__divider" ? "|" : "?"));
        expect(row).toEqual(["a", "b", "|", "c"]);
    });

    it("lays the groups out in the toolbar's order, whatever order they were registered in", () => {
        const { container } = mount([fakeOption("theme", "display"), fakeOption("print", "report"), fakeOption("validate", "checks"), fakeOption("violations", "entry")]);

        const ids = Array.from(container.querySelectorAll("[data-testid]")).map(element => element.getAttribute("data-testid"));
        expect(ids).toEqual(["violations", "validate", "print", "theme"]);
    });

    it("keeps a host's option registered later with the built-ins of its group", () => {
        const { container } = mount([fakeOption("details", "report"), fakeOption("theme", "display"), fakeOption("host", "report")]);

        const ids = Array.from(container.querySelectorAll("[data-testid]")).map(element => element.getAttribute("data-testid"));
        expect(ids).toEqual(["details", "host", "theme"]);
    });

    it("tells every option to open its tooltip below, out of the way of the bar's top edge", () => {
        const seen: Array<IReportEditorOptionProps> = [];
        mount([{ ...fakeOption("a"), Component: props => { seen.push(props); return null; } }]);

        expect(seen.at(-1)!.tooltipPlacement).toBe("bottom");
    });

    it("hands the user to each option, for the ones that act in their name", () => {
        const seen: Array<IReportEditorOptionProps> = [];
        mount([{ ...fakeOption("a"), Component: props => { seen.push(props); return null; } }], rivera);

        expect(seen.at(-1)!.user).toEqual(rivera);
    });

    it("hands them no user when the host said none", () => {
        const seen: Array<IReportEditorOptionProps> = [];
        mount([{ ...fakeOption("a"), Component: props => { seen.push(props); return null; } }]);

        expect(seen.at(-1)!.user).toBeUndefined();
    });

    it("hands each option the report's bundle, gathered from the form when asked", () => {
        const seen: Array<IReportEditorOptionProps> = [];
        mount([{ ...fakeOption("a"), Component: props => { seen.push(props); return null; } }]);

        expect(seen.at(-1)!.getBundle()).toMatchObject({ comments: [], data: { name: "Fake Form", status: "draft" }, version: 1 });
    });

    it("draws itself again when a controller an option depends on changes, so an option waiting on one shows once it has", () => {
        const comment: IReviewComment = { at: 1, author: { id: "reviewer-1", name: "Reviewer One" }, id: "c-1", isResolved: false, source: "reviewer", target: { level: "form" }, text: "Needs a narrative." };
        const { container, controllers } = mount([{ ...fakeOption("review"), dependencies: [IReviewController], canShow: ({ controllers }) => controllers.getController<IReviewController>(IReviewController).comments.length > 0 }]);

        expect(container.querySelector("[data-testid='review']")).toBeNull();

        act(() => controllers.getController<IReviewController>(IReviewController).load([comment]));

        expect(container.querySelector("[data-testid='review']")).not.toBeNull();
    });

    it("does not draw itself again when a controller changes without changing the options showing", () => {
        let renders = 0;
        const { controllers } = mount([{ id: "counted", title: "counted", group: "report", Component: () => { renders += 1; return null; } }]);
        const rendersBefore = renders;

        act(() => controllers.getController<IPrintController>(IPrintController).begin({ copyId: "fake-copy", copyName: "Fake copy", layout: "top-down", pageNames: [], printedAt: new Date(2026, 11, 12, 14, 5), redacts: [] }));

        expect(renders).toBe(rendersBefore);
    });
});
