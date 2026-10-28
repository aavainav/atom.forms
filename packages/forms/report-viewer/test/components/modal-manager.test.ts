import { act, createElement } from "react";
import { Mock, afterEach, describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";

import ModalManager from "../../src/components/modal/manager";
import { IModal, IModalService, ModalService } from "../../src/services/modal";
import { INotificationService, NotificationService } from "../../src/services/notification";

interface IMounted {
    readonly container: HTMLElement;
    readonly service: ModalService;
    readonly showNotification: Mock<INotificationService["showNotification"]>;
}

/** Mounts the real manager against a real modal service, and a real notification service whose notifications are watched. */
function mount(): IMounted {
    const service = new ModalService();
    const notificationService = new NotificationService();
    const showNotification = vi.spyOn(notificationService, "showNotification");
    const services = createServices(registration => {
        registration.registerInstance(IModalService, service);
        registration.registerInstance(INotificationService, notificationService);
    });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ModalManager)));

    return { container, service, showNotification };
}

const button = (container: HTMLElement, text: string): HTMLButtonElement | undefined =>
    Array.from(container.querySelectorAll("button")).find(candidate => candidate.textContent?.includes(text));

// the shared cleanup clears the body, but not the class an open modal leaves on it
afterEach(() => {
    document.body.className = "";
});

describe("ModalManager", () => {
    it("shows each modal the service opens, and takes it down when it closes", () => {
        const { container, service } = mount();
        let opened!: IModal;
        act(() => { opened = service.showConfirmModal({ message: "Start over?", onCancel: async () => { }, onConfirm: async () => { } }); });

        expect(container.querySelector(".modal-body")!.textContent).toBe("Start over?");

        act(() => opened.close());

        expect(container.querySelector(".modal")).toBeNull();
    });

    /** A save the host refuses must not leave the officer behind a modal with every button dead. */
    it("shows why an action failed, and leaves the modal up with its buttons usable", async () => {
        const { container, service, showNotification } = mount();
        act(() => {
            service.showSaveChangesModal({
                onCancel: async () => { },
                onDiscard: async () => { },
                onSave: async () => { throw new Error("The host is unreachable."); }
            });
        });

        act(() => button(container, "Save")!.click());
        await settle();

        expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "The host is unreachable." });
        expect(container.querySelector(".modal")).not.toBeNull();
        expect(button(container, "Save")!.disabled).toBe(false);
        expect(button(container, "Cancel")!.disabled).toBe(false);
    });
});
