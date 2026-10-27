import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { fakeServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext } from "@forms/core";

import NotificationManager from "../../src/components/notification/manager";
import { maxNotifications } from "../../src/components/notification/notification-items";
import { INotificationService, NotificationService } from "../../src/services/notification";
import { fakeForm } from "../fixtures/fake-form";

// without AnimationEvent react-dom takes jsdom for an old browser and listens for the webkit-prefixed event
vi.hoisted(() => { (globalThis as { AnimationEvent?: unknown }).AnimationEvent = class extends Event { }; });

/** What a mounted manager is tested through. */
interface IMounted {
    readonly container: HTMLElement;
    readonly controllers: ControllerManager;
    readonly service: NotificationService;
}

/** Mounts the real manager, and the real notification it renders, against a real service, for a report's controllers. */
function mount(): IMounted {
    const service = new NotificationService();
    const services = fakeServices([[INotificationService, service]]);
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm());

    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services },
        createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(NotificationManager))));

    return { container, controllers, service };
}

function shown(container: HTMLElement): Array<Element> {
    return Array.from(container.querySelectorAll(".f-notification"));
}

function countdown(container: HTMLElement): Element | null {
    return container.querySelector(".f-notification__countdown");
}

/** Lets the countdown run out, which is what closes a notification; jsdom runs no animations of its own. */
function endCountdown(container: HTMLElement): void {
    act(() => { countdown(container)!.dispatchEvent(new Event("animationend", { bubbles: true })); });
}

describe("NotificationManager", () => {
    it("closes a notification when its countdown ends", () => {
        const { container, service } = mount();
        act(() => service.showNotification({ message: "Saved.", type: "success" }));

        expect(shown(container)).toHaveLength(1);

        endCountdown(container);

        expect(shown(container)).toHaveLength(0);
    });

    it("shows a repeat once, with its count, and restarts the countdown", () => {
        const { container, service } = mount();
        act(() => service.showNotification({ message: "3 validation issue(s) found.", type: "danger" }));
        const first = countdown(container);

        act(() => service.showNotification({ message: "3 validation issue(s) found.", type: "danger" }));
        act(() => service.showNotification({ message: "3 validation issue(s) found.", type: "danger" }));

        expect(shown(container)).toHaveLength(1);
        expect(container.textContent).toContain("×3");
        expect(countdown(container)).not.toBe(first);
    });

    it("keeps a notification up, with no countdown, when its duration is 0", () => {
        const { container, service } = mount();
        act(() => service.showNotification({ duration: 0, message: "Stays.", type: "info" }));

        expect(shown(container)).toHaveLength(1);
        expect(countdown(container)).toBeNull();
    });

    it("keeps only the newest few", () => {
        const { container, service } = mount();
        act(() => {
            for (let index = 0; index <= maxNotifications; index++) {
                service.showNotification({ message: `Message ${index}`, type: "info" });
            }
        });

        expect(shown(container)).toHaveLength(maxNotifications);
        expect(container.textContent).not.toContain("Message 0");
    });

    it("closes one notification without touching the others", () => {
        const { container, service } = mount();
        act(() => {
            service.showNotification({ message: "First", type: "info" });
            service.showNotification({ message: "Second", type: "info" });
        });

        act(() => { (container.querySelector(".btn-close") as HTMLElement).click(); });

        expect(shown(container).map(element => element.textContent)).toEqual(["Second"]);
    });

    /** "3 validation issue(s) found." was of the last report, not the blank one started in its place. */
    it("clears what it shows when a different report comes in", () => {
        const { container, controllers, service } = mount();
        act(() => service.showNotification({ message: "3 validation issue(s) found.", type: "danger" }));

        act(() => controllers.getFormController().setForm(fakeForm({ id: "form-2" })));

        expect(shown(container)).toHaveLength(0);
    });

    it("keeps what it shows through a change to the same report", () => {
        const { container, controllers, service } = mount();
        act(() => service.showNotification({ message: "Saved.", type: "success" }));

        act(() => controllers.getFormController().setForm(fakeForm({ status: "issued" })));

        expect(shown(container)).toHaveLength(1);
    });
});
