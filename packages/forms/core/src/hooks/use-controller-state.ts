import { IController, IControllerToken } from "../controllers/controller";
import { useControllers, IsSameAnswer } from "./use-controllers";

/** Works out an answer from one controller. */
export type SelectState<TController extends IController, T> = (controller: TController) => T;

/** Re-renders with what `select` answers of one controller, whenever it changes or a controller it depends on does; `isEqual` keeps an equal answer from re-rendering. */
export function useControllerState<TController extends IController, T>(token: IControllerToken<TController>, select: SelectState<TController, T>, isEqual: IsSameAnswer<T> = Object.is): T {
    return useControllers<T>([token], current => select(current.getController<TController>(token)), isEqual);
}
