import React, { useMemo } from "react";
import { useSearchParams } from "react-router";
import { ReportEditor } from "@forms/report-editor";

import { setup } from "../../report-editor-setup";
import { createExampleDataManager } from "../../example-data";

/** The catalog form the items are put onto: its violator and owner both take a person, so applying one offers a choice. */
const catalogIdentity = { name: "S438 Citation", version: "1.0" };

/** Demonstrates the S438's dropzones, filled from the sandbox's own Records feature, which this page turns on. */
export default function DropzoneDemoPage(): React.JSX.Element {
    const [searchParams, setSearchParams] = useSearchParams();

    const dataManager = useMemo(() => createExampleDataManager(catalogIdentity, searchParams, setSearchParams), [searchParams]);

    return <ReportEditor setup={setup} identity={catalogIdentity} dataManager={dataManager} role="author" settings={{ optionRules: { records: { enabled: true } }, showOptions: true }} />;
}
