import { IModule, IServiceRegistration } from "@shrub/core";

import { IModalService, INotificationService, ModalService, NotificationService } from "./services";

/** Registers the services a product shows its modals and notifications through. */
export class WorkbenchModule implements IModule {
    readonly name = "workbench";

    configureServices(registration: IServiceRegistration): void {
        registration.register<IModalService, ModalService>(IModalService, ModalService);
        registration.register<INotificationService, NotificationService>(INotificationService, NotificationService);
    }
}
