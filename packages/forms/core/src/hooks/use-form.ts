import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

import { IControllerManager } from "../controllers/controller-manager";
import { IFormController } from "../controllers/form-controller";
import { FormModel } from "../models/form";

/** Subscribes to the form controller, re-rendering with the current form whenever an edit is applied. */
export function useForm<TForm extends FormModel<any>>(controller: IFormController<TForm>): TForm {
    // stable subscribe, keyed on the cached controller; the event hands back a listener, not an unsubscribe
    const subscribe = useCallback((onStoreChange: () => void) => {
        const listener = controller.onChanged(onStoreChange);
        return () => listener.remove();
    }, [controller]);

    // the snapshot is the form itself, whose identity changes exactly when an edit lands
    return useSyncExternalStore(subscribe, () => controller.form, () => controller.form);
}

/** Resolves the form controller, loading the form only the first time it is seen, and holds the manager while mounted; one caller per manager. */
export function useFormController<TForm extends FormModel<any>>(controllers: IControllerManager, form: TForm): IFormController<TForm> {
    useEffect(() => {
        const putAway = (): void => controllers.close();
        // a page the browser restores from its cache is not mounted again, so nothing else says it is back
        const shownAgain = (event: PageTransitionEvent): void => {
            if (event.persisted) {
                controllers.reopen();
            }
        };

        controllers.retain();
        window.addEventListener("pagehide", putAway);
        window.addEventListener("pageshow", shownAgain);

        return () => {
            window.removeEventListener("pagehide", putAway);
            window.removeEventListener("pageshow", shownAgain);
            controllers.release();
        };
    }, [controllers]);

    const seeded = useRef<{ readonly controllers: IControllerManager; readonly form: TForm } | undefined>(undefined);

    // resolved during render, only for a form or manager not yet seeded, so a swapped-in form is not undone
    if (seeded.current?.controllers !== controllers || seeded.current.form !== form) {
        seeded.current = { controllers, form };
        return controllers.loadForm(form);
    }

    return controllers.getFormController<TForm>();
}
