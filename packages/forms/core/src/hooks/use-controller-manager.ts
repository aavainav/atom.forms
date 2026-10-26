import { createContext, useContext } from "react";

import { IController, IControllerToken } from "../controllers/controller";
import { IControllerManager } from "../controllers/controller-manager";

/** The manager of the report being shown, for every component below it; provided where the manager is made. */
export const ControllerManagerContext = createContext<IControllerManager | undefined>(undefined);

/** Gets the report's controller manager from the nearest provider; throws outside one. */
export function useControllerManager(): IControllerManager {
    const manager = useContext(ControllerManagerContext);

    if (!manager) {
        throw new Error("useControllerManager must be used within a ControllerManagerContext provider.");
    }

    return manager;
}

/** Gets the controller the token names from the report's manager, as `useService` does a service; it does not re-render on change, so read state with `useControllerState`. */
export function useController<TController extends IController>(token: IControllerToken<TController>): TController {
    return useControllerManager().getController(token);
}
