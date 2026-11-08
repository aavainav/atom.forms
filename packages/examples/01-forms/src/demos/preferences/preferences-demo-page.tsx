import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { IActor, IReportViewerComponent, ReportViewer } from "@forms/report-viewer";

import { setup } from "../../report-viewer-setup";
import PreferencesLog from "./preferences-log";
import { createExampleDataManager } from "../../example-data";

const identity = { name: "S438 Citation", version: "1.0" };
const officer: IActor = { agency: "Planet Express", badgeId: "2999", id: "fry", name: "Philip J. Fry", rank: "Delivery Boy" };

/** Demonstrates `onPreferencesChanged`: star a violation and the new preferences appear in the log; this host keeps them in sessionStorage. */
export default function PreferencesDemoPage(): React.JSX.Element {
    const [searchParams, setSearchParams] = useSearchParams();
    const [component, setComponent] = useState<IReportViewerComponent | null>(null);

    const dataManager = useMemo(() => createExampleDataManager(identity, searchParams, setSearchParams), [searchParams]);

    return (
        <div className="d-flex align-items-start" style={{ gap: "1rem" }}>
            <div className="flex-grow-1" style={{ minWidth: 0 }}>
                <ReportViewer
                    setup={setup}
                    ref={setComponent}
                    identity={identity}
                    dataManager={dataManager}
                    role="author"
                    settings={{ showOptions: true, user: officer }}
                />
            </div>
            <div style={{ width: 380, flexShrink: 0 }}>
                <PreferencesLog component={component} />
            </div>
        </div>
    );
}
