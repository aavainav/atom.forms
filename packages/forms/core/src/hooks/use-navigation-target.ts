import { INavigationController, INavigationTarget } from "../controllers/navigation-controller";
import { useEventValue } from "./use-event-value";

/** Subscribes to the navigation controller, re-rendering whenever a navigation is requested or cleared. */
export function useNavigationTarget(controller: INavigationController) {
    return useEventValue<INavigationTarget | undefined>(controller.onChanged, () => controller.target);
}
