import React, { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { IReportData, IReportReference } from "@forms/core";
import { IReportViewerDataManager, ReportViewer } from "@forms/report-viewer";

import { setup } from "../../report-viewer-setup";
import CreatedReportsLog, { ICreatedReport } from "./created-reports-log";
import { fry } from "../../example-actors";
import { createExampleDataManager } from "../../example-data";

const identity = { name: "Demo Crash Report", version: "2026-10" };

/** Demonstrates Start a report for a person: save the crash, create a citation for one of its people, and see what the host is handed. */
export default function ChildReportsDemoPage(): React.JSX.Element {
    const [searchParams, setSearchParams] = useSearchParams();
    const [created, setCreated] = useState<ReadonlyArray<ICreatedReport>>([]);
    const nextId = useRef(0);

    // the sandbox's own host, with each report it is handed logged beside the form
    const dataManager = useMemo((): IReportViewerDataManager | undefined => {
        const host = createExampleDataManager(identity, searchParams, setSearchParams);

        return host && {
            ...host,
            createReport: async (report: IReportData, link: IReportReference): Promise<void> => {
                await host.createReport?.(report, link);
                setCreated(current => [{ id: nextId.current++, link, report }, ...current]);
            }
        };
    }, [searchParams]);

    return (
        <div className="d-flex align-items-start" style={{ gap: "1rem" }}>
            <div className="flex-grow-1" style={{ minWidth: 0 }}>
                <ReportViewer
                    setup={setup}
                    identity={identity}
                    dataManager={dataManager}
                    role="author"
                    settings={{ optionRules: { "report-data": { enabled: true } }, showOptions: true, user: fry }}
                />
            </div>
            <div style={{ width: 380, flexShrink: 0 }}>
                <CreatedReportsLog created={created} onClear={() => setCreated([])} />
            </div>
        </div>
    );
}
