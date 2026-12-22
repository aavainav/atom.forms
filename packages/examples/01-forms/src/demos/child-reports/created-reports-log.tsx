import React from "react";
import { IReportData, IReportReference, FButton, FCode, FListGroup, FListGroupItem } from "@forms/core";

/** A report created from the crash, as the host was handed it. */
export interface ICreatedReport {
    readonly id: number;
    /** How the crash names it, which the host adds to the crash's record. */
    readonly link: IReportReference;
    /** The report itself, built and numbered by the report editor, for the host to keep. */
    readonly report: IReportData;
}

interface ICreatedReportsLogProps {
    readonly created: ReadonlyArray<ICreatedReport>;

    onClear: () => void;
}

/** Lists every report the report editor handed the host's `childReports.create`, newest first: the link back, then the report's data. */
export default function CreatedReportsLog({ created, onClear }: ICreatedReportsLogProps): React.JSX.Element {
    return (
        <div className="position-sticky" style={{ top: "1rem" }}>
            <div className="d-flex justify-content-between align-items-center mb-1">
                <h6 className="mb-0">
                    Created reports
                    <span className="badge text-bg-light fw-normal ms-2">{created.length}</span>
                </h6>
                <FButton size="small" variant="outline-secondary" text="Clear" disabled={!created.length} onClick={onClear} />
            </div>
            <p className="text-muted small">Save the crash, then use Start a report for a person to see what the host is handed.</p>
            <div style={{ maxHeight: "calc(100vh - 9rem)", overflowY: "auto" }}>
                {created.length === 0 && <div className="text-muted small">Nothing created yet.</div>}
                <FListGroup>
                    {created.map(({ id, link, report }) => (
                        <FListGroupItem key={id}>
                            <div className="small fw-bold mb-1">Link</div>
                            <FCode>{JSON.stringify(link, null, 2)}</FCode>
                            <div className="small fw-bold mt-2 mb-1">Report</div>
                            <FCode>{JSON.stringify(report, null, 2)}</FCode>
                        </FListGroupItem>
                    ))}
                </FListGroup>
            </div>
        </div>
    );
}
