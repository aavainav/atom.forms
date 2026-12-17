import { beforeEach, describe, expect, it } from "vitest";

import { defaultDurations, maxNotifications, IWorkbenchNotification, NotificationService } from "../../src/services/notification";

describe("NotificationService", () => {
    let service: NotificationService;
    let raised: Array<IWorkbenchNotification>;

    beforeEach(() => {
        service = new NotificationService();
        raised = [];
        service.onShowNotification(notification => { raised.push(notification); });
    });

    it("raises the notification it was given", () => {
        service.showNotification({ message: "Saved.", type: "success" });

        expect(raised).toEqual([{ message: "Saved.", type: "success" }]);
    });

    it("carries a title through when one is given", () => {
        service.showNotification({ message: "Could not save.", title: "Error", type: "danger" });

        expect(raised[0].title).toBe("Error");
    });

    it("raises once per notification, in order", () => {
        service.showNotification({ message: "First", type: "info" });
        service.showNotification({ message: "Second", type: "warning" });

        expect(raised.map(notification => notification.message)).toEqual(["First", "Second"]);
    });

    it("reaches every subscriber", () => {
        let second = 0;
        service.onShowNotification(() => { second += 1; });

        service.showNotification({ message: "Saved.", type: "success" });

        expect(raised).toHaveLength(1);
        expect(second).toBe(1);
    });

    it("raises nothing to a subscriber that has been removed", () => {
        let removed = 0;
        const listener = service.onShowNotification(() => { removed += 1; });

        listener.remove();
        service.showNotification({ message: "Saved.", type: "success" });

        expect(removed).toBe(0);
        expect(raised).toHaveLength(1);
    });

    it("holds a notification once, with its type's default duration", () => {
        service.showNotification({ message: "Saved.", type: "success" });

        expect(service.notifications).toEqual([{ count: 1, duration: defaultDurations.success, key: "success:Saved.", message: "Saved.", type: "success" }]);
    });

    it("takes the duration a notification names, 0 included", () => {
        service.showNotification({ duration: 1234, message: "A", type: "info" });
        service.showNotification({ duration: 0, message: "B", type: "danger" });

        expect(service.notifications.map(item => item.duration)).toEqual([1234, 0]);
    });

    it("counts a repeat rather than adding another, leaving it where it was", () => {
        service.showNotification({ message: "First", type: "danger" });
        service.showNotification({ message: "Second", type: "info" });
        service.showNotification({ message: "First", type: "danger" });

        expect(service.notifications.map(item => [item.message, item.count])).toEqual([["First", 2], ["Second", 1]]);
    });

    it("keeps the same message under a different type apart", () => {
        service.showNotification({ message: "Same", type: "info" });
        service.showNotification({ message: "Same", type: "danger" });

        expect(service.notifications).toHaveLength(2);
    });

    it("keeps only the newest few, pushing the oldest out", () => {
        for (let index = 0; index <= maxNotifications; index++) {
            service.showNotification({ message: `Message ${index}`, type: "info" });
        }

        expect(service.notifications).toHaveLength(maxNotifications);
        expect(service.notifications[0].message).toBe("Message 1");
    });

    it("does not push one out to count a repeat", () => {
        for (let index = 0; index < maxNotifications; index++) {
            service.showNotification({ message: `Message ${index}`, type: "info" });
        }

        service.showNotification({ message: "Message 0", type: "info" });

        expect(service.notifications).toHaveLength(maxNotifications);
    });

    it("closes the notification with the key given, leaving the others", () => {
        service.showNotification({ message: "First", type: "info" });
        service.showNotification({ message: "Second", type: "info" });

        service.closeNotification(service.notifications[0].key);

        expect(service.notifications.map(item => item.message)).toEqual(["Second"]);
    });

    it("clears every notification", () => {
        service.showNotification({ message: "First", type: "info" });
        service.showNotification({ duration: 0, message: "Stays.", type: "warning" });

        service.clearNotifications();

        expect(service.notifications).toEqual([]);
    });

    it("says when the notifications change, and not for a close or a clear that changes nothing", () => {
        let changes = 0;
        service.onNotificationsChanged(() => { changes += 1; });

        service.closeNotification("info:Nothing");
        service.clearNotifications();
        service.showNotification({ message: "First", type: "info" });
        service.closeNotification("info:Nothing");
        service.closeNotification(service.notifications[0].key);
        service.clearNotifications();

        expect(changes).toBe(2);
    });
});
