import { INavigationController } from "../controllers/navigation-controller";
import { useEventValue } from "./use-event-value";

/** Subscribes to the navigation controller, re-rendering with the id of the page showing whenever it changes. */
export function useActivePageId(controller: INavigationController) {
    return useEventValue<string | undefined>(controller.onChanged, () => controller.activePageId);
}
