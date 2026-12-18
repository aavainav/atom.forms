import React from "react";

import { buildClasses } from "../../utils/class-names";

export type FStatusBarGroupAlignment = "start" | "end";

interface IFStatusBarGroupProps {
    /** Which end of the status bar the group sits at; defaults to start. */
    readonly align?: FStatusBarGroupAlignment;
}

/** A run of what a status bar shows, kept together. */
export default function FStatusBarGroup({ align = "start", children }: React.PropsWithChildren<IFStatusBarGroupProps>): React.JSX.Element {
    return <div className={buildClasses("f-status-bar__group", align === "end" && "f-status-bar__group--end")}>{children}</div>;
}
