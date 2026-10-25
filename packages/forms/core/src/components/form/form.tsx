import React from "react";

interface IFFormProps {
    /** The id of the report the form holds, as the wrapper's DOM id; undefined for a report never saved. */
    readonly id: string | undefined;
}

export default function FForm({ id, children }: React.PropsWithChildren<IFFormProps>): React.JSX.Element {
    return (
        <div id={id} className="f-form container-fluid min-vh-100">
            <div className="f-form__body">{children}</div>
        </div>
    );
}
