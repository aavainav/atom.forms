import React from "react";

/** A line along the bottom of a frame, pinned there, its groups laid out in a row. */
export default function FStatusBar({ children }: React.PropsWithChildren): React.JSX.Element {
    return <footer className="f-status-bar">{children}</footer>;
}
