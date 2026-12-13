import React from "react";

import { formatMilitaryTime, formatUsDate } from "../../utils/date-time-format";

interface IFCopyLineProps {
    /** The name of the copy printed, such as "Court copy". */
    readonly copyName: string;
    /** How many pages the copy prints. */
    readonly pageCount: number;
    /** Where the page falls in the copy, counting from one. */
    readonly pageNumber: number;
    /** When the print began. */
    readonly printedAt: Date;
    /** The report's number, left off while the report has none. */
    readonly reportNumber?: string;
    /** What the form calls its number, such as "ticket number". */
    readonly reportNumberTerm: string;
}

/** The line printed under each page of a copy: which copy it is, the report's number, where the page falls in the copy, and when it was printed. */
export default function FCopyLine({ copyName, pageCount, pageNumber, printedAt, reportNumber, reportNumberTerm }: IFCopyLineProps): React.JSX.Element {
    // the term is worded for mid-sentence ("ticket number"), and starts its part of the line here
    const term = reportNumberTerm.charAt(0).toUpperCase() + reportNumberTerm.slice(1);

    return (
        <div className="f-copy-line">
            <span className="f-copy-line__copy">{copyName}</span>
            {reportNumber && <span>{`${term} ${reportNumber}`}</span>}
            <span>{`Page ${pageNumber} of ${pageCount}`}</span>
            <span>{`Printed ${formatUsDate(printedAt)} ${formatMilitaryTime(printedAt)}`}</span>
        </div>
    );
}
