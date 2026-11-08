import React from "react";

import { IFormController } from "../../controllers/form-controller";
import { useControllerState } from "../../hooks/use-controller-state";
import { buildClasses } from "../../utils/class-names";

interface IFFormProps {
    /** The id of the report the form holds, as the wrapper's DOM id; undefined for a report never saved. */
    readonly id: string | undefined;
}

export default function FForm({ id, children }: React.PropsWithChildren<IFFormProps>): React.JSX.Element {
    // a closed box is shaded only while the report is edited; a viewable one is closed throughout, and keeps its paper look
    const isEditable = useControllerState<IFormController, boolean>(IFormController, controller => controller.form.mode === "editable");

    return (
        // fills what is left of the column it sits in, which the report viewer gives it
        <div id={id} className={buildClasses("f-form container-fluid flex-grow-1", isEditable ? "f-form--editable" : "")}>
            <div className="f-form__body">{children}</div>
        </div>
    );
}
