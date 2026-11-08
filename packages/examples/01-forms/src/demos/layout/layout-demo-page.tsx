import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { FormLayout } from "@forms/core";
import { IActor, ReportViewer } from "@forms/report-viewer";

import { setup } from "../../report-viewer-setup";
import { createExampleDataManager } from "../../example-data";

const identity = { name: "Demo Citation", version: "1.0" };
const officer: IActor = { agency: "Planet Express", badgeId: "2999", id: "fry", name: "Philip J. Fry", rank: "Delivery Boy" };

/** The display name for each layout. */
const layoutLabels: Record<FormLayout, string> = {
    paper: "Paper",
    wizard: "Wizard"
};

/** What each layout should be showing, so it reads without the code. */
const layoutDescriptions: Record<FormLayout, string> = {
    paper: "Paper: the form as it prints, a page per tab.",
    wizard: "Wizard: one section per step, fields stacked with underlines and the paper-only headings hidden. Printing and review stay paper."
};

/** Demonstrates the report viewer's layouts: the demo citation on paper or as a wizard, switched in place. */
export default function LayoutDemoPage(): React.JSX.Element {
    const [searchParams, setSearchParams] = useSearchParams();
    const [layout, setLayout] = useState<FormLayout>("wizard");

    const dataManager = useMemo(() => createExampleDataManager(identity, searchParams, setSearchParams), [searchParams]);

    return (
        <div className="d-flex flex-column">
            <div className="d-flex align-items-center mb-3" style={{ gap: "1rem" }}>
                <div className="btn-group" role="group" aria-label="Layout">
                    {(Object.keys(layoutLabels) as Array<FormLayout>).map(demoLayout => (
                        <button
                            key={demoLayout}
                            id={`layout-demo-${demoLayout}`}
                            type="button"
                            className={`btn ${layout === demoLayout ? "btn-primary" : "btn-outline-primary"}`}
                            aria-pressed={layout === demoLayout}
                            onClick={() => setLayout(demoLayout)}
                        >
                            {layoutLabels[demoLayout]}
                        </button>
                    ))}
                </div>
                <div className="text-muted">{layoutDescriptions[layout]}</div>
            </div>
            <ReportViewer
                setup={setup}
                identity={identity}
                dataManager={dataManager}
                role="author"
                settings={{ layout, showOptions: true, user: officer }}
            />
        </div>
    );
}
