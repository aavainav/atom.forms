// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { fakeServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, FormMode, FormModel } from "@forms/core";
import { getReviewController, IReviewComment } from "@forms/review";
import { WorkflowService } from "@forms/workflow";

import { ReportViewerOptions } from "../../src/components/report-viewer-options";
import { IModalService, IReportViewerOption, IReportViewerService, ReportViewerService } from "../../src/services";

/** A form on the real form's prototype, so it is a form without a cast: the bar reads only its mode. */
function fakeForm(mode: FormMode = "editable"): FormModel<any> {
    return Object.assign(Object.create(FormModel.prototype), {
        history: [],
        id: "form-1",
        mode,
        name: "Fake Form",
        status: "draft",
        type: "none",
        version: "1.0",
        extractData: () => ({ name: "Fake Form", status: "draft", type: "none", version: "1.0" }),
        getIsDirty: () => false,
        mapper: undefined
    });
}

/** An option whose component renders nothing but its own id, so a mount can be checked for which options showed up, and in what order. */
/** A service that offers the given options whatever the context. */
function fakeService(options: ReadonlyArray<IReportViewerOption>): IReportViewerService {
    return { getOptionContext: () => ({}), getOptions: () => options } as unknown as IReportViewerService;
}

function fakeOption(id: string): IReportViewerOption {
    return {
        id,
        title: id,
        Component: (): React.JSX.Element => createElement("span", { "data-testid": id }, id)
    };
}

/** Mounts the bar over a fake form, against a service offering the given options -- or against the service given. */
function mount(options: ReadonlyArray<IReportViewerOption>, reportViewerService: IReportViewerService = fakeService(options)) {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm());

    const modalService = { showModal: vi.fn() } as unknown as IModalService;
    const services = fakeServices([[IReportViewerService, reportViewerService], [IModalService, modalService]]);

    const { container } = mountElement(createElement(
        ServicesContext.Provider,
        { value: services },
        createElement(ReportViewerOptions, { catalogItem: {} as never, controllers, onError: vi.fn() })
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

    it("floats at the bottom left, stacked in a column", () => {
        const bar = mount([fakeOption("a")]).container.querySelector("#report-viewer-options")!;

        expect(bar.className).toContain("flex-column");
        expect(bar.className).toContain("position-fixed");
        expect(bar.className).toContain("bottom-0");
        expect(bar.className).toContain("start-0");
        expect(bar.className).not.toContain("end-0");
    });

    it("spaces every option but the first apart vertically, not horizontally", () => {
        const { container } = mount([fakeOption("a"), fakeOption("b"), fakeOption("c")]);
        const items = container.querySelectorAll("#report-viewer-options > div");

        expect(items[0].className).toBe("");
        expect(items[1].className).toBe("mt-2");
        expect(items[2].className).toBe("mt-2");
        expect(Array.from(items).some(item => item.className.includes("ms-"))).toBe(false);
    });

    it("draws itself again when a controller changes, so an option waiting on one shows once it has", () => {
        const comment: IReviewComment = { at: 1, author: { id: "reviewer-1", name: "Reviewer One" }, id: "c-1", isResolved: false, target: { level: "form" }, text: "Needs a narrative." };
        const service = new ReportViewerService({} as never, new WorkflowService());
        service.registerOption({ ...fakeOption("review"), canShow: ({ controllers }) => getReviewController(controllers).comments.length > 0 });
        const { container, controllers } = mount([], service);

        expect(container.querySelector("[data-testid='review']")).toBeNull();

        act(() => getReviewController(controllers).load([comment]));

        expect(container.querySelector("[data-testid='review']")).not.toBeNull();
    });

    it("does not draw itself again when a controller changes without changing the options showing", () => {
        let renders = 0;
        const service = new ReportViewerService({} as never, new WorkflowService());
        service.registerOption({ id: "counted", title: "counted", Component: () => { renders += 1; return null; } });
        const { controllers } = mount([], service);
        const rendersBefore = renders;

        act(() => controllers.getPrintController().begin({ layout: "top-down", pageNames: [] }));

        expect(renders).toBe(rendersBefore);
    });
});
