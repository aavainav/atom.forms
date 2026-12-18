import { act, createElement, ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";

import { Workbench } from "../../src/components/workbench";
import { IModalService, ModalService } from "../../src/services/modal";
import { INotificationService, NotificationService } from "../../src/services/notification";

/** What a test fills the workbench with. */
interface IMountOptions {
    /** What it holds at the toolbar's end. */
    readonly actions?: ReactNode;
    /** What it holds at the toolbar's start. */
    readonly toolbar?: ReactNode;
}

/** What a mounted workbench is tested through. */
interface IMounted {
    /** Where it was drawn. */
    readonly container: HTMLElement;
    /** The service whose modals it shows. */
    readonly modalService: ModalService;
    /** The service whose notifications it shows. */
    readonly notificationService: NotificationService;
}

/** Mounts the real workbench, against real services, around content of a product's own. */
function mount({ actions, toolbar }: IMountOptions = {}): IMounted {
    const modalService = new ModalService();
    const notificationService = new NotificationService();
    const services = createServices(registration => {
        registration.registerInstance(IModalService, modalService);
        registration.registerInstance(INotificationService, notificationService);
    });

    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services },
        createElement(Workbench, { actions, toolbar }, createElement("div", { id: "content" }))));

    return { container, modalService, notificationService };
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
});
