import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, unmountAll } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext, FormMode } from "@forms/core";
import { IReviewComment, IReviewController, ReviewTarget } from "@forms/feature-review";

import ReviewManager from "../../src/components/review/manager";
import { AssistantService, IAssistantService, IReportAssistant } from "../../src/services/assistant";
import { IReportEditorDataManager } from "../../src/services/report-editor";
import { IModalService, ModalService } from "../../src/services/modal";
import { IReviewService, ReviewService } from "../../src/services/review";
import { ValidationService } from "../../src/services/validation";
import { dataManagerWith } from "../fixtures/data-manager";
import { fakeAssistant } from "../fixtures/fake-assistant";
import { fakeForm } from "../fixtures/fake-form";

const rivera = { id: "4471", name: "Sgt. Rivera" };
const report: ReviewTarget = { level: "form" };
const held: IReviewComment = { at: 1, author: { id: "9", name: "Lt. Osei" }, id: "held-1", isResolved: false, source: "reviewer", target: report, text: "Needs a narrative." };

interface IMountOptions {
    /** The host's assistant; none when omitted. */
    readonly assistant?: IReportAssistant;
    /** Comments the report editor form has already loaded onto the controller when the manager mounts. */
    readonly comments?: ReadonlyArray<IReviewComment>;
    readonly dataManager?: Partial<IReportEditorDataManager<any>>;
    readonly mode?: FormMode;
}

/** Mounts the real manager, and the layer and panel it renders, over a form with no fields and against a real review service. */
function mount(options: IMountOptions = {}) {
    const { mode = "reviewable" } = options;
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm({ mode, status: "inReview", type: "crash", getFieldPlacements: () => new Map(), getPages: () => [], getPagesFor: () => [] }));

    // the report editor form holds the user and the comments on the controller before this mounts
    controllers.setUser(rivera);
    const review = controllers.getController<IReviewController>(IReviewController);
    review.load(options.comments ?? []);

    const reviewService = new ReviewService();
    const assistantService = new AssistantService(new ValidationService());
    const onError = vi.fn();

    if (options.assistant) {
        assistantService.registerAssistant(options.assistant);
    }

    const services = createServices(registration => {
        registration.registerInstance(IAssistantService, assistantService);
        registration.registerInstance(IModalService, new ModalService());
        registration.registerInstance(IReviewService, reviewService);
    });
    const manager = (dataManager = options.dataManager) => createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(ReviewManager, { dataManager: dataManager && dataManagerWith(dataManager), onError })));
    const mounted = mountElement(manager());
    const { container } = mounted;
    const render = (dataManager = options.dataManager): void => mounted.render(manager(dataManager));

    return { container, controllers, onError, render, review, reviewService };
}

describe("ReviewManager", () => {
    describe("saving", () => {
        it("writes nothing until a comment changes, and does not write back what was loaded before it mounted", () => {
            const writeComments = vi.fn(async () => undefined);

            mount({ comments: [held], dataManager: { writeComments } });

            expect(writeComments).not.toHaveBeenCalled();
        });

        it("writes all the comments after each change", async () => {
            const writeComments = vi.fn(async () => undefined);
            const { review } = mount({ comments: [held], dataManager: { writeComments } });

            await act(async () => { review.add(report, "Wrong date."); });
            expect(writeComments).toHaveBeenLastCalledWith(review.comments);
            expect(review.comments).toHaveLength(2);

            await act(async () => { review.setResolved("held-1", true); });
            expect(writeComments).toHaveBeenCalledTimes(2);
            expect(writeComments).toHaveBeenLastCalledWith(review.comments);
        });

        it("works with no data manager, the comments lasting as long as the form is on screen", async () => {
            const { review } = mount();

            await act(async () => { review.add(report, "Needs a narrative."); });

            expect(review.comments).toHaveLength(1);
        });

        it("writes one at a time, following a change that lands mid-write with one write of the latest comments", async () => {
            const finishes: Array<() => void> = [];
            const writeComments = vi.fn((_comments: ReadonlyArray<IReviewComment>) => new Promise<void>(resolve => { finishes.push(resolve); }));
            const { review } = mount({ dataManager: { writeComments } });

            await act(async () => { review.add(report, "First."); });
            await act(async () => { review.add(report, "Second."); });
            await act(async () => { review.add(report, "Third."); });

            expect(writeComments).toHaveBeenCalledTimes(1);

            await act(async () => { finishes[0](); });

            expect(writeComments).toHaveBeenCalledTimes(2);
            expect(writeComments.mock.calls[1][0]).toHaveLength(3);

            await act(async () => { finishes[1](); });

            expect(writeComments).toHaveBeenCalledTimes(2);
        });

        it("reports comments that cannot be written, and goes on saving the next change", async () => {
            const writeComments = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
            const { onError, review } = mount({ dataManager: { writeComments } });

            await act(async () => { review.add(report, "First."); });
            expect(onError).toHaveBeenCalledWith("The review comments could not be saved.");

            await act(async () => { review.add(report, "Second."); });
            expect(writeComments).toHaveBeenCalledTimes(2);
        });

        it("reads the data manager as it is now, not as it was when it mounted", async () => {
            const first = vi.fn(async () => undefined);
            const second = vi.fn(async () => undefined);
            const { render, review } = mount({ dataManager: { writeComments: first } });

            render({ writeComments: second });
            await act(async () => { review.add(report, "Wrong date."); });

            expect(first).not.toHaveBeenCalled();
            expect(second).toHaveBeenCalledTimes(1);
        });

        it("stops saving once it is unmounted", async () => {
            const writeComments = vi.fn(async () => undefined);
            const { review } = mount({ dataManager: { writeComments } });

            unmountAll();
            review.add(report, "Wrong date.");

            expect(writeComments).not.toHaveBeenCalled();
        });
    });

    describe("the assistant", () => {
        it("reads a submitted report as the supervisor opens it, and its suggestions are written back with the comments", async () => {
            const writeComments = vi.fn(async () => undefined);
            const { assistant, crossCheck } = fakeAssistant([{ fieldKeys: [], message: "No narrative." }]);

            const { review } = mount({ assistant, comments: [held], dataManager: { writeComments } });
            await act(async () => undefined);

            expect(crossCheck).toHaveBeenCalledTimes(1);
            expect(review.comments).toMatchObject([held, { source: "assistant", text: "No narrative." }]);
            expect(writeComments).toHaveBeenLastCalledWith(review.comments);
        });

        it("reads nothing where the host gave no assistant", async () => {
            const { review } = mount({ comments: [held] });
            await act(async () => undefined);

            expect(review.comments).toEqual([held]);
        });
    });

    it("mounts no panel of its own, which is the panel manager's", () => {
        expect(mount().container.querySelector(".offcanvas")).toBeNull();
    });
});
