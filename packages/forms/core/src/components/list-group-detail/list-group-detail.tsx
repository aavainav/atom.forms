import React from "react";

interface IFListGroupDetailProps {
    readonly id?: string;
    /** What the fact is. */
    readonly label: string;
}

/** A row in a list group stating one fact: what it is, then its value, the label quieter. It cannot be acted on. */
export default function FListGroupDetail({ id, label, children }: React.PropsWithChildren<IFListGroupDetailProps>): React.JSX.Element {
    return (
        <div id={id} className="list-group-item">
            <div className="f-list-group-detail">
                <span className="f-list-group-detail__label">{label}</span>
                <span className="f-list-group-detail__value">{children}</span>
            </div>
        </div>
    );
}
