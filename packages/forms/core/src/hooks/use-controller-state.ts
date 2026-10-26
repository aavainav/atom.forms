import { IController, IControllerToken } from "../controllers/controller";
import { useControllers } from "./use-controllers";

/** Re-renders with what `select` answers of one controller, whenever it changes or a controller it depends on does; `isEqual` keeps an equal answer from re-rendering. */
export function useControllerState<TController extends IController, T>(token: IControllerToken<TController>, select: (controller: TController) => T, isEqual: (previous: T, next: T) => boolean = Object.is): T {
    return useControllers<T>([token], current => select(current.getController<TController>(token)), isEqual);
}
