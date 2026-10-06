import { IDragAndDropController, IDropTarget } from "../controllers/drag-and-drop-controller";
import { useEventValue } from "./use-event-value";

/** Subscribes to the drag-and-drop controller, re-rendering whenever a dropzone is registered, changes, or goes. */
export function useDropTargets(controller: IDragAndDropController) {
    // a new array only when the targets change
    return useEventValue<ReadonlyArray<IDropTarget>>(controller.onChanged, () => controller.targets);
}
