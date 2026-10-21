import React from "react";

import { buildClasses } from "../../utils/class-names";

export type FToolbarGroupAlignment = "start" | "end";

interface IFToolbarGroupProps {
    /** Which end of the toolbar the group sits at; defaults to start. */
    readonly align?: FToolbarGroupAlignment;
    readonly id?: string;
}

/** A run of controls in a toolbar, kept together when the bar wraps. */
export default function FToolbarGroup({ align = "start", id, children }: React.PropsWithChildren<IFToolbarGroupProps>): React.JSX.Element {
    return <div id={id} className={buildClasses("f-toolbar__group", align === "end" && "f-toolbar__group--end")}>{children}</div>;
}
