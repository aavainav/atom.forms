import React, { useMemo } from "react";
import { useSearchParams } from "react-router";
import { ReportEditor } from "@forms/report-editor";

import { setup } from "../../report-editor-setup";
import { createExampleDataManager } from "../../example-data";

/** The catalog form the items are put onto: its violator and owner both take a person, so applying one offers a choice. */
const catalogIdentity = { name: "S438 Citation", version: "1.0" };

/** Demonstrates the S438's dropzones. Its records sit outside the form, so they wait for host features, which can share the form's controllers. */
export default function DropzoneDemoPage(): React.JSX.Element {
    const [searchParams, setSearchParams] = useSearchParams();

    const dataManager = useMemo(() => createExampleDataManager(catalogIdentity, searchParams, setSearchParams), [searchParams]);

    return (
        <div className="d-flex" style={{ gap: "1rem" }}>
            <div style={{ width: 220, flexShrink: 0 }}>
                <h6>Drag onto the form, or apply</h6>
                <p className="small text-muted">The records come back once a host can add features to the report editor.</p>
            </div>
            <div className="flex-grow-1">
                <ReportEditor setup={setup} identity={catalogIdentity} dataManager={dataManager} role="author" settings={{ showOptions: true }} />
            </div>
        </div>
    );
}
