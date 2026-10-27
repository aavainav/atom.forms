import React, { useEffect, useRef, useState } from "react";
import { useService } from "@common/react";
import { useControllerState, useDisposables, IFormController, FNotification } from "@forms/core";

import { IReportViewerNotificationItem, addNotification } from "./notification-items";
import { INotificationService } from "../../services/notification";

/** Defines a manager component for displaying notifications in the window; they clear when a different report comes in. */
export default function NotificationManager(): React.JSX.Element | null {
    const disposables = useDisposables();

    const [notifications, setNotifications] = useState<Array<IReportViewerNotificationItem>>([]);
    const notificationService = useService<INotificationService>(INotificationService);

    const formId = useControllerState<IFormController, string | undefined>(IFormController, controller => controller.form.id);
    const shownFor = useRef(formId);

    useEffect(() => {
        disposables.add(notificationService.onShowNotification(notification => {
            setNotifications(prev => addNotification(prev, notification));
        }));
    }, [notificationService]);

    // what was said was of the last report
    useEffect(() => {
        if (shownFor.current !== formId) {
            shownFor.current = formId;
            setNotifications([]);
        }
    }, [formId]);

    const removeNotification = (key: string): void => {
        setNotifications(prev => prev.filter(notification => notification.key !== key));
    };

    return (
        <div className="f-report-viewer__notifications">
            {notifications.map(notification => (
                <FNotification
                    count={notification.count}
                    dismissible={true}
                    duration={notification.duration}
                    key={notification.key}
                    type={notification.type}
                    onClose={() => removeNotification(notification.key)}
                >
                    {notification.message}
                </FNotification>
            ))}
        </div>
    );
}
