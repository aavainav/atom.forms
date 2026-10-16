import React from "react";

/** A heading between a timeline's entries, such as the day they fall on. */
export default function FTimelineHeading({ children }: React.PropsWithChildren): React.JSX.Element {
    return <div className="f-timeline__heading">{children}</div>;
}
