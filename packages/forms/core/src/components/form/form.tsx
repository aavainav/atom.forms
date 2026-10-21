import React from "react";

import { FormModel } from "../../models/form";

interface IFFormProps {
    readonly form: FormModel<any>;
}

export default function FForm({ form, children }: React.PropsWithChildren<IFFormProps>): React.JSX.Element {
    return (
        <div id={form.id} className="f-form container-fluid min-vh-100">
            <div className="f-form__body">{children}</div>
        </div>
    );
}
