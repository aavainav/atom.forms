import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";

import NotificationManager from "../../src/components/notification/manager";
import { maxNotifications, INotificationService, NotificationService } from "../../src/services/notification";

// without AnimationEvent react-dom takes jsdom for an old browser and listens for the webkit-prefixed event
vi.hoisted(() => { (globalThis as { AnimationEvent?: unknown }).AnimationEvent = class extends Event { }; });

/** What a mounted manager is tested through. */
interface IMounted {
    readonly container: HTMLElement;
    readonly service: NotificationService;
}

/** Mounts the real manager, and the real notification it renders, against a real service: the one given, or a new one. */
function mount(service: NotificationService = new NotificationService()): IMounted {
    const services = createServices(registration => registration.registerInstance(INotificationService, service));

    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(NotificationManager)));

    return { container, service };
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

        act(() => { container.querySelector<HTMLElement>(".btn-close")!.click(); });

        expect(shown(container).map(element => element.textContent)).toEqual(["Second"]);
    });

    it("takes down every notification when the service clears them", () => {
        const { container, service } = mount();
        act(() => {
            service.showNotification({ message: "3 validation issue(s) found.", type: "danger" });
            service.showNotification({ duration: 0, message: "Stays.", type: "info" });
        });

        act(() => service.clearNotifications());

        expect(shown(container)).toHaveLength(0);
    });

    it("starts with none, taking down what a workbench before it left showing", () => {
        const left = new NotificationService();
        left.showNotification({ duration: 0, message: "Left showing.", type: "info" });

        const { container, service } = mount(left);

        expect(shown(container)).toHaveLength(0);
        expect(service.notifications).toEqual([]);
    });
});
