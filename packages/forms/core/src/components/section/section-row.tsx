import React from "react";

interface IFSectionRowProps {
    /** Which row of its collection it is, counting from zero, which marks it so the wizard layout can show it alone. */
    readonly index: number;
}

/** One row of a section collection, such as a passenger. */
export const FSectionRow = ({ index, children }: React.PropsWithChildren<IFSectionRowProps>): React.JSX.Element =>
    <div className="f-section-row" data-row-index={index}>{children}</div>;
