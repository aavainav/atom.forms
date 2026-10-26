import React from "react";

interface IFFormProps {
    /** The id of the report the form holds, as the wrapper's DOM id; undefined for a report never saved. */
    readonly id: string | undefined;
}

export default function FForm({ id, children }: React.PropsWithChildren<IFFormProps>): React.JSX.Element {
    return (
        // fills what is left of the column it sits in, which the report viewer gives it
        <div id={id} className="f-form container-fluid flex-grow-1">
            <div className="f-form__body">{children}</div>
        </div>
    );
}
