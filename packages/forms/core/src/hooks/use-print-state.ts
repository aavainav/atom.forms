import { IPrintController, IPrintState } from "../controllers/print-controller";
import { useEventValue } from "./use-event-value";

/** Subscribes to the print controller, re-rendering whenever a print begins or ends. */
export function usePrintState(controller: IPrintController) {
    return useEventValue<IPrintState | undefined>(controller.onChanged, () => controller.state);
}
