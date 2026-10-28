import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, fake, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { IFormController, IPrintController, ControllerManager, ControllerManagerContext, FormMode, FormModel } from "@forms/core";
import { IReviewComment, IReviewController } from "@forms/review";
import { WorkflowService } from "@forms/workflow";

import { ReportViewerOptions } from "../../src/components/report-viewer-options";
import { IModalService, IReportViewerOption, IReportViewerOptionProps, IReportViewerService, ModalService, ReportViewerOptionGroup, ReportViewerService } from "../../src/services";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";

/** A form in the given mode, which is all the bar reads. */
function formIn(mode: FormMode = "editable"): FormModel<any> {
    return fakeForm({ mode, type: "none", extractData: () => ({ name: "Fake Form", status: "draft", type: "none", version: "1.0" }) });
}

/** An option whose component renders nothing but its own id, so a mount can be checked for which options showed up, and in what order. */
/** A service that offers the given options whatever the context. */
function fakeService(options: ReadonlyArray<IReportViewerOption>): IReportViewerService {
    return fake<ReportViewerService>(ReportViewerService, { getOptionDependencies: () => [IFormController], getOptions: () => [...options] });
}

function fakeOption(id: string, group: ReportViewerOptionGroup = "report"): IReportViewerOption {
    return {
        id,
        title: id,
        group,
        Component: (): React.JSX.Element => createElement("span", { "data-testid": id }, id)
    };
}

/** Mounts the bar over a fake form, against a service offering the given options -- or against the service given. */
function mount(options: ReadonlyArray<IReportViewerOption>, reportViewerService: IReportViewerService = fakeService(options)) {
    const controllers = new ControllerManager();
    controllers.loadForm(formIn());

    const modalService = fake<ModalService>(ModalService, { showModal: vi.fn() });
    const services = createServices(registration => {
        registration.registerInstance(IReportViewerService, reportViewerService);
        registration.registerInstance(IModalService, modalService);
    });

    const { container } = mountElement(createElement(
        ServicesContext.Provider,
        { value: services },
        createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(ReportViewerOptions, { catalogItem: fakeCatalogItem(), onError: vi.fn() }))
    ));

    return { container, controllers };
}

describe("ReportViewerOptions", () => {
    it("renders every option the service offers, in the order it gives them", () => {
        const { container } = mount([fakeOption("a"), fakeOption("b")]);

        const ids = Array.from(container.querySelectorAll("[data-testid]")).map(element => element.getAttribute("data-testid"));
        expect(ids).toEqual(["a", "b"]);
    });

    it("renders nothing when the service offers no options", () => {
        const { container } = mount([]);

        expect(container.querySelector("#report-viewer-options")!.children).toHaveLength(0);
    });

    it("sits in the toolbar's options row", () => {
        expect(mount([fakeOption("a")]).container.querySelector("#report-viewer-options")!.className).toBe("f-toolbar__group");
    });

    it("puts a divider between groups, and none inside one or at either end", () => {
        const { container } = mount([fakeOption("a", "checks"), fakeOption("b", "checks"), fakeOption("c", "display")]);

        const row = Array.from(container.querySelector("#report-viewer-options")!.children)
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
        const seen: Array<IReportViewerOptionProps> = [];
        mount([{ ...fakeOption("a"), Component: props => { seen.push(props); return null; } }]);

        expect(seen.at(-1)!.tooltipPlacement).toBe("bottom");
    });

    it("draws itself again when a controller an option depends on changes, so an option waiting on one shows once it has", () => {
        const comment: IReviewComment = { at: 1, author: { id: "reviewer-1", name: "Reviewer One" }, id: "c-1", isResolved: false, target: { level: "form" }, text: "Needs a narrative." };
        const service = new ReportViewerService(new FormCatalogService(), new WorkflowService());
        service.registerOption({ ...fakeOption("review"), dependencies: [IReviewController], canShow: ({ controllers }) => controllers.getController<IReviewController>(IReviewController).comments.length > 0 });
        const { container, controllers } = mount([], service);

        expect(container.querySelector("[data-testid='review']")).toBeNull();

        act(() => controllers.getController<IReviewController>(IReviewController).load([comment]));

        expect(container.querySelector("[data-testid='review']")).not.toBeNull();
    });

    it("does not draw itself again when a controller changes without changing the options showing", () => {
        let renders = 0;
        const service = new ReportViewerService(new FormCatalogService(), new WorkflowService());
        service.registerOption({ id: "counted", title: "counted", group: "report", Component: () => { renders += 1; return null; } });
        const { controllers } = mount([], service);
        const rendersBefore = renders;

        act(() => controllers.getController<IPrintController>(IPrintController).begin({ layout: "top-down", pageNames: [] }));

        expect(renders).toBe(rendersBefore);
    });
});
