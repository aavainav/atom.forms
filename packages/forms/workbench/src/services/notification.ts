import { IEvent, EventEmitter } from "@common/event-emitter";
import { createService, Singleton } from "@shrub/core";

export const INotificationService = createService<INotificationService>("forms-workbench-notification-service");

/** The most notifications shown at once; a newer one pushes the oldest out. */
export const maxNotifications = 3;

/** How long each type stays up, in milliseconds. */
export const defaultDurations: Record<IWorkbenchNotification["type"], number> = {
    danger: 10000,
    info: 5000,
    success: 5000,
    warning: 8000
};

/** Defines a service for showing notifications to the user for the application, holding the ones showing. */
export interface INotificationService {
    /** The notifications showing, oldest first. */
    readonly notifications: ReadonlyArray<IWorkbenchNotificationItem>;
    /** An event that is raised when the notifications showing change. */
    readonly onNotificationsChanged: IEvent<void>;
    /** An event that is raised when a notification is shown. */
    readonly onShowNotification: IEvent<IWorkbenchNotification>;
    /** Takes down every notification showing, as when a different report comes in. */
    clearNotifications(): void;
    /** Takes down the notification with the specified key, when it is closed or its countdown ends. */
    closeNotification(key: string): void;
    /** Shows the specified notification, counting it again instead when one saying the same thing is showing. */
    showNotification(notification: IWorkbenchNotification): void;
}

/** Defines a notification to display in the workbench. */
export interface IWorkbenchNotification {
    /** How long, in milliseconds, the notification stays up before closing itself; 0 keeps it up until closed. Defaults by type. */
    readonly duration?: number;
    /** The message to display in the notification. */
    readonly message: string;
    /** An optional title for the notification. */
    readonly title?: string;
    /** The type of notification that determines how it will be styled. */
    readonly type: "danger" | "info" | "success" | "warning";
}

/** A notification showing, as the service holds it. */
export interface IWorkbenchNotificationItem {
    /** How many times it was raised while showing. */
    readonly count: number;
    /** How long, in milliseconds, before it closes itself; 0 keeps it up until closed. */
    readonly duration: number;
    /** The same type saying the same thing is the same notification. */
    readonly key: string;
    /** The message to display in the notification. */
    readonly message: string;
    /** The type of notification that determines how it will be styled. */
    readonly type: IWorkbenchNotification["type"];
}

@Singleton
export class NotificationService implements INotificationService {
    private readonly _notificationsChanged = new EventEmitter("notifications-changed");
    private readonly _showNotification = new EventEmitter<IWorkbenchNotification>("show-notification");
    private _notifications: ReadonlyArray<IWorkbenchNotificationItem> = [];

    get notifications(): ReadonlyArray<IWorkbenchNotificationItem> {
        return this._notifications;
    }

    get onNotificationsChanged(): IEvent<void> {
        return this._notificationsChanged.event;
    }

    get onShowNotification(): IEvent<IWorkbenchNotification> {
        return this._showNotification.event;
    }

    clearNotifications(): void {
        if (this._notifications.length) {
            this.setNotifications([]);
        }
    }

    closeNotification(key: string): void {
        if (this._notifications.some(item => item.key === key)) {
            this.setNotifications(this._notifications.filter(item => item.key !== key));
        }
    }

    showNotification(notification: IWorkbenchNotification): void {
        this.setNotifications(this.addNotification(notification));
        this._showNotification.emit(notification);
    }

    /** Adds a notification, counting it again instead when one saying the same thing is showing, and keeps only the newest few. */
    private addNotification(notification: IWorkbenchNotification): ReadonlyArray<IWorkbenchNotificationItem> {
        const key = `${notification.type}:${notification.message}`;
        const duration = notification.duration ?? defaultDurations[notification.type];

        if (this._notifications.some(item => item.key === key)) {
            return this._notifications.map(item => item.key === key ? { ...item, count: item.count + 1, duration } : item);
        }

        return [...this._notifications, { count: 1, duration, key, message: notification.message, type: notification.type }].slice(-maxNotifications);
    }

    private setNotifications(notifications: ReadonlyArray<IWorkbenchNotificationItem>): void {
        this._notifications = notifications;
        this._notificationsChanged.emit();
    }
}
