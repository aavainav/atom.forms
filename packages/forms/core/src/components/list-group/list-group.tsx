import React from "react";

import { buildClasses } from "../../utils/class-names";

interface IFListGroupProps {
    readonly id?: string;
    readonly borderless?: boolean;
    readonly flush?: boolean;
    /** Whether the group casts a small shadow, lifting it off what it sits on; defaults to off. */
    readonly shadow?: boolean;
}

export default function FListGroup({ id, borderless = false, flush = false, shadow = false, children }: React.PropsWithChildren<IFListGroupProps>): React.JSX.Element {
    return (
        <div id={id} className={buildClasses("list-group", borderless ? "list-group-borderless" : "", flush ? "list-group-flush" : "", shadow ? "shadow-sm" : "")}>
            {children}
        </div>
    );
}
