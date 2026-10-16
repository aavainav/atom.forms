import React from "react";

/** A bar of controls, its groups laid out in a row that wraps. */
export default function FToolbar({ children }: React.PropsWithChildren): React.JSX.Element {
    return <div className="f-toolbar">{children}</div>;
}
