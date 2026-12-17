import React, { useLayoutEffect, useState } from "react";
import { useService } from "@common/react";
import { useEventValue, FNotification } from "@forms/core";

import { INotificationService, IWorkbenchNotificationItem } from "../../services/notification";

/** Defines a manager component for displaying the notifications the service holds, until they close or the service clears them. */
export default function NotificationManager(): React.JSX.Element | null {
    const notificationService = useService<INotificationService>(INotificationService);
    const notifications = useEventValue<ReadonlyArray<IWorkbenchNotificationItem>>(notificationService.onNotificationsChanged, () => notificationService.notifications);
    const [hasCleared, setHasCleared] = useState<boolean>(false);

    // the service outlives a workbench: what the last one left goes before this one shows any
    useLayoutEffect(() => {
        if (!hasCleared) {
            notificationService.clearNotifications();
            setHasCleared(true);
        }
    }, [hasCleared, notificationService]);

    return (
        <div className="f-report-editor__notifications">
            {hasCleared && notifications.map(notification => (
                <FNotification
                    count={notification.count}
                    dismissible={true}
                    duration={notification.duration}
                    key={notification.key}
                    type={notification.type}
                    onClose={() => notificationService.closeNotification(notification.key)}
                >
                    {notification.message}
                </FNotification>
            ))}
        </div>
    );
}
