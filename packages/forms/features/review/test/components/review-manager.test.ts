import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, unmountAll } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext } from "@forms/core";

import { IReviewManagerProps, ReviewManager } from "../../src/components/review-manager";
import { IReviewController } from "../../src/controllers/review-controller";
import { IReviewComment } from "../../src/models/review-comment";
import { IAssistantService, IReportAssistant, AssistantService } from "../../src/services/assistant";
import { fakeAssistant } from "../fixtures/fake-assistant";
import { osei, report, review } from "../fixtures/review-form";
import { reviewingControllers } from "../fixtures/transcript-form";

const held: IReviewComment = { at: 1, author: osei, id: "held-1", isResolved: false, source: "reviewer", target: report, text: "Needs a narrative." };

interface IMountOptions {
    /** The host's assistant; none when omitted. */
    readonly assistant?: IReportAssistant;
    /** Comments the host has already loaded onto the controller when the manager mounts. */
    readonly comments?: ReadonlyArray<IReviewComment>;
    /** The controllers holding the report; the package's review fixture's when omitted. */
    readonly controllers?: ControllerManager;
    /** Where the comments are written; nowhere when omitted. */
    readonly writeComments?: IReviewManagerProps["writeComments"];
}

/** Mounts the real manager, and the layer it renders, against a real assistant service. */
function mount(options: IMountOptions = {}) {
    const controllers = options.controllers ?? review().controllers;

    // the host holds the comments on the controller before this mounts
    const controller = controllers.getController<IReviewController>(IReviewController);
    controller.load(options.comments ?? []);

    const assistantService = new AssistantService();
    const onError = vi.fn();
    const showModal = vi.fn();

    if (options.assistant) {
        assistantService.registerAssistant(options.assistant);
    }

    const services = createServices(registration => registration.registerInstance(IAssistantService, assistantService));
    const manager = (writeComments = options.writeComments) => createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(ReviewManager, { onError, showModal, writeComments })));
    const mounted = mountElement(manager());
    const { container } = mounted;
    const render = (writeComments = options.writeComments): void => mounted.render(manager(writeComments));

    return { container, controller, onError, render };
}

describe("ReviewManager", () => {
    describe("saving", () => {
        it("writes nothing until a comment changes, and does not write back what was loaded before it mounted", () => {
            const writeComments = vi.fn(async () => undefined);

            mount({ comments: [held], writeComments });

            expect(writeComments).not.toHaveBeenCalled();
        });

        it("writes all the comments after each change", async () => {
            const writeComments = vi.fn(async () => undefined);
            const { controller } = mount({ comments: [held], writeComments });

            await act(async () => { controller.add(report, "Wrong date."); });
            expect(writeComments).toHaveBeenLastCalledWith(controller.comments);
            expect(controller.comments).toHaveLength(2);

            await act(async () => { controller.setResolved("held-1", true); });
            expect(writeComments).toHaveBeenCalledTimes(2);
            expect(writeComments).toHaveBeenLastCalledWith(controller.comments);
        });

        it("works with no writer, the comments lasting as long as the form is on screen", async () => {
            const { controller } = mount();

            await act(async () => { controller.add(report, "Needs a narrative."); });

            expect(controller.comments).toHaveLength(1);
        });

        it("writes one at a time, following a change that lands mid-write with one write of the latest comments", async () => {
            const finishes: Array<() => void> = [];
            const writeComments = vi.fn((_comments: ReadonlyArray<IReviewComment>) => new Promise<void>(resolve => { finishes.push(resolve); }));
            const { controller } = mount({ writeComments });

            await act(async () => { controller.add(report, "First."); });
            await act(async () => { controller.add(report, "Second."); });
            await act(async () => { controller.add(report, "Third."); });

            expect(writeComments).toHaveBeenCalledTimes(1);

            await act(async () => { finishes[0](); });

            expect(writeComments).toHaveBeenCalledTimes(2);
            expect(writeComments.mock.calls[1][0]).toHaveLength(3);

            await act(async () => { finishes[1](); });

            expect(writeComments).toHaveBeenCalledTimes(2);
        });

        it("reports comments that cannot be written, and goes on saving the next change", async () => {
            const writeComments = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
            const { controller, onError } = mount({ writeComments });

            await act(async () => { controller.add(report, "First."); });
            expect(onError).toHaveBeenCalledWith("The review comments could not be saved.");

            await act(async () => { controller.add(report, "Second."); });
            expect(writeComments).toHaveBeenCalledTimes(2);
        });

        it("writes through the writer it is given now, not the one it mounted with", async () => {
            const first = vi.fn(async () => undefined);
            const second = vi.fn(async () => undefined);
            const { controller, render } = mount({ writeComments: first });

            render(second);
            await act(async () => { controller.add(report, "Wrong date."); });

            expect(first).not.toHaveBeenCalled();
            expect(second).toHaveBeenCalledTimes(1);
        });

        it("stops saving once it is unmounted", async () => {
            const writeComments = vi.fn(async () => undefined);
            const { controller } = mount({ writeComments });

            unmountAll();
            controller.add(report, "Wrong date.");

            expect(writeComments).not.toHaveBeenCalled();
        });
    });

    describe("the assistant", () => {
        it("reads a submitted report as the supervisor opens it, and its suggestions are written back with the comments", async () => {
            const writeComments = vi.fn(async () => undefined);
            const { assistant, crossCheck } = fakeAssistant([{ fieldKeys: [], message: "No narrative." }]);

            const { controller } = mount({ assistant, comments: [held], controllers: await reviewingControllers(), writeComments });
            await act(async () => undefined);

            expect(crossCheck).toHaveBeenCalledTimes(1);
            expect(controller.comments).toMatchObject([held, { source: "assistant", text: "No narrative." }]);
            expect(writeComments).toHaveBeenLastCalledWith(controller.comments);
        });

        it("reads nothing where the host gave no assistant", async () => {
            const { controller } = mount({ comments: [held], controllers: await reviewingControllers() });
            await act(async () => undefined);

            expect(controller.comments).toEqual([held]);
        });
    });

    it("mounts no panel of its own, which is the host's", () => {
        expect(mount().container.querySelector(".offcanvas")).toBeNull();
    });
});
