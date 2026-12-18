import { act, createElement, ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext } from "@forms/core";

import { Workbench } from "../../src/components/workbench";
import { IPanelController } from "../../src/controllers/panel-controller";
import { IModalService, ModalService } from "../../src/services/modal";
import { INotificationService, NotificationService } from "../../src/services/notification";

/** What a test fills the workbench with. */
interface IMountOptions {
    /** What it holds at the toolbar's end. */
    readonly actions?: ReactNode;
    /** What its side panel holds. */
    readonly panel?: ReactNode;
    /** What it holds at the status bar's end. */
    readonly statusEnd?: ReactNode;
    /** What it holds at the status bar's start. */
    readonly statusStart?: ReactNode;
    /** What it holds at the toolbar's start. */
    readonly toolbar?: ReactNode;
}

/** What a mounted workbench is tested through. */
interface IMounted {
    /** Where it was drawn. */
    readonly container: HTMLElement;
    /** The controllers it was drawn under, whose panel controller opens its side panel. */
    readonly controllers: ControllerManager;
    /** The service whose modals it shows. */
    readonly modalService: ModalService;
    /** The service whose notifications it shows. */
    readonly notificationService: NotificationService;
}

/** Mounts the real workbench, against real services and controllers, around content of a product's own. */
function mount({ actions, panel, statusEnd, statusStart, toolbar }: IMountOptions = {}): IMounted {
    const controllers = new ControllerManager();
    const modalService = new ModalService();
    const notificationService = new NotificationService();
    const services = createServices(registration => {
        registration.registerInstance(IModalService, modalService);
        registration.registerInstance(INotificationService, notificationService);
    });

    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services },
        createElement(ControllerManagerContext.Provider, { value: controllers },
            createElement(Workbench, { actions, panel, statusEnd, statusStart, toolbar }, createElement("div", { id: "content" })))));

    return { container, controllers, modalService, notificationService };
}

// the shared cleanup clears the body, but not the class an open modal leaves on it
afterEach(() => {
    document.body.className = "";
});

describe("Workbench", () => {
    it("holds what it is given for the toolbar's start before what it is given for its end", () => {
        const { container } = mount({ actions: createElement("span", { id: "actions" }), toolbar: createElement("span", { id: "options" }) });

        expect(Array.from(container.querySelector(".f-toolbar")!.children).map(child => child.id)).toEqual(["options", "actions"]);
    });

    it("leaves the toolbar empty when it is given nothing for it, which the theme hides", () => {
        expect(mount().container.querySelector(".f-toolbar")!.children).toHaveLength(0);
    });

    it("pins the toolbar and the notifications together at the top, the notifications hung below the bar", () => {
        const top = mount().container.querySelector(".f-workbench__top")!;

        expect(Array.from(top.children).map(child => child.className)).toEqual(["f-toolbar", "f-workbench__notifications"]);
    });

    it("draws the product's content beneath the toolbar", () => {
        const { container } = mount();
        const top = container.querySelector(".f-workbench__top")!;

        expect(top.compareDocumentPosition(container.querySelector("#content")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("shows the modals its service opens", () => {
        const { container, modalService } = mount();

        act(() => { modalService.showConfirmModal({ message: "Start over?", onCancel: async () => { }, onConfirm: async () => { } }); });

        expect(container.querySelector(".modal-body")!.textContent).toBe("Start over?");
    });

    it("shows the notifications its service raises, below the toolbar", () => {
        const { container, notificationService } = mount();

        act(() => notificationService.showNotification({ duration: 0, message: "Report saved.", type: "success" }));

        expect(container.querySelector(".f-workbench__notifications")!.textContent).toContain("Report saved.");
    });

    describe("the side panel", () => {
        it("has one, on the right, closed until a panel is opened", () => {
            const panels = mount().container.querySelectorAll(".offcanvas");

            expect(panels).toHaveLength(1);
            expect(panels[0].classList).toContain("offcanvas-end");
            expect(panels[0].classList).not.toContain("show");
        });

        it("opens while the panel controller holds a panel open, and closes with it", () => {
            const { container, controllers } = mount();
            const panel = controllers.getController<IPanelController>(IPanelController);
            const isOpen = (): boolean => container.querySelector("#workbench-panel__offcanvas")!.classList.contains("show");

            act(() => panel.show("details"));
            expect(isOpen()).toBe(true);

            act(() => panel.close());
            expect(isOpen()).toBe(false);
        });

        /** What it holds hears what opens a panel, so it is there while the panel is closed too. */
        it("holds what it is given, closed or open", () => {
            const { container, controllers } = mount({ panel: createElement("div", { id: "contents" }) });
            expect(container.querySelector("#workbench-panel__offcanvas #contents")).not.toBeNull();

            act(() => controllers.getController<IPanelController>(IPanelController).show("details"));
            expect(container.querySelector("#workbench-panel__offcanvas #contents")).not.toBeNull();
        });
    });

    describe("the status bar", () => {
        it("holds what it is given for its start before what it is given for its end", () => {
            const { container } = mount({ statusEnd: createElement("span", { id: "end" }), statusStart: createElement("span", { id: "start" }) });

            expect(Array.from(container.querySelector(".f-status-bar")!.children).map(child => child.id)).toEqual(["start", "end"]);
        });

        it("leaves the status bar empty when it is given nothing for it, which the theme hides", () => {
            expect(mount().container.querySelector(".f-status-bar")!.children).toHaveLength(0);
            expect(mount({ statusEnd: false, statusStart: false }).container.querySelector(".f-status-bar")!.children).toHaveLength(0);
        });

        it("comes last, beneath the product's content, where the theme pins it to the bottom", () => {
            const { container } = mount({ statusStart: createElement("span") });
            const bar = container.querySelector(".f-status-bar");

            expect(container.querySelector("#content")!.nextElementSibling).toBe(bar);
            expect(container.querySelector(".f-workbench")!.lastElementChild).toBe(bar);
        });
    });
});
