import React from "react";

/** Entries along one line, a dot on it for each. */
export default function FTimeline({ children }: React.PropsWithChildren): React.JSX.Element {
    return <div className="f-timeline">{children}</div>;
}
