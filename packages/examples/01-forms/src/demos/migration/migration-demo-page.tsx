import React, { useEffect, useMemo, useRef, useState } from "react";
import { FButton, IReportData } from "@forms/core";
import { IAuditService, IReportBundle, IReportEditorComponent, IReportEditorDataManager, IReviewComment, ReportEditor } from "@forms/report-editor";

import { setup } from "../../report-editor-setup";
import AuditLog from "../audit/audit-log";
import { createScenarios, IHeldReport, IScenario, MigrationScenario } from "./migration-demo-data";
import MigrationPanel from "./migration-panel";

/** The demo crash with no version named, so the catalog answers its latest edition, as a host opening a report would ask. */
const catalogIdentity = { name: "Demo Crash Report" };

/** The host's records, one per scenario, held in one place the data manager reads when the report editor asks. */
interface IScenarioStore {
    scenarios: Record<MigrationScenario, IScenario>;
}

const officer = { agency: "Planet Express", badgeId: "2999", id: "fry", name: "Philip J. Fry", rank: "Delivery Boy" };

/** Demonstrates a report saved on an earlier edition of its form being opened on the latest: brought forward while it is in progress, kept as filed once finished. */
export default function MigrationDemoPage(): React.JSX.Element {
    const auditService = setup.get<IAuditService>(IAuditService);
    const reportEditorRef = useRef<IReportEditorComponent>(null);

    const [scenario, setScenario] = useState<MigrationScenario>("inProgress");
    // stands in for the host's database, read when the report editor asks: a save writes over the scenario's record, and Reset puts them all back
    const [store] = useState<IScenarioStore>(() => ({ scenarios: createScenarios() }));
    // a save changes the store, which the panel is drawn from, so it draws again
    const [, setSaves] = useState(0);
    // a reset opens the report again from the store, which a save does not
    const [resets, setResets] = useState(0);
    const [opened, setOpened] = useState<IReportBundle>();

    const scenarios = store.scenarios;
    const held = scenarios[scenario].report;

    const dataManager = useMemo((): IReportEditorDataManager => {
        const update = (change: (report: IHeldReport) => IHeldReport) => {
            store.scenarios = { ...store.scenarios, [scenario]: { ...store.scenarios[scenario], report: change(store.scenarios[scenario].report) } };
            setSaves(count => count + 1);
        };

        return {
            audit: null,
            childReports: null,
            comments: {
                write: async (comments: ReadonlyArray<IReviewComment>) => update(report => ({ ...report, comments }))
            },
            formSettings: null,
            numbers: null,
            preferences: null,
            presets: null,
            snapshots: null,
            templates: null,
            record: {
                read: async () => {
                    const { comments, data, status } = store.scenarios[scenario].report;
                    return { comments, data, status };
                },
                write: async (data: IReportData) => update(report => ({ ...report, data, status: data.status }))
            }
        };
    }, [scenario, store]);

    // the audit's first records go out just after the report opens, so what the report editor holds is read then, and again as it changes
    useEffect(() => {
        const listener = auditService.onRecord(() => setOpened(reportEditorRef.current?.getBundle()));
        return () => listener.remove();
    }, [auditService]);

    const open = (next: MigrationScenario) => {
        setOpened(undefined);
        setScenario(next);
    };

    const reset = () => {
        setOpened(undefined);
        store.scenarios = createScenarios();
        setResets(count => count + 1);
    };

    return (
        <div className="d-flex flex-column">
            <div className="d-flex align-items-end mb-3" style={{ gap: "1rem" }}>
                <div>
                    <label className="form-label" htmlFor="migration-demo-scenario">Open a report</label>
                    <select id="migration-demo-scenario" className="form-select" value={scenario} onChange={(e) => open(e.target.value as MigrationScenario)}>
                        {(Object.keys(scenarios) as Array<MigrationScenario>).map(key => <option key={key} value={key}>{scenarios[key].label}</option>)}
                    </select>
                </div>
                <FButton variant="outline-secondary" text="Reset" onClick={reset} />
            </div>
            <div className="text-muted mb-3">{scenarios[scenario].description}</div>
            <div className="d-flex align-items-start" style={{ gap: "1rem" }}>
                <div className="flex-grow-1" style={{ minWidth: 0 }}>
                    {/* keyed so a change of scenario, or a reset, opens the report again from what the host holds */}
                    <ReportEditor
                        key={`${scenario}:${resets}`}
                        setup={setup}
                        ref={reportEditorRef}
                        identity={catalogIdentity}
                        dataManager={dataManager}
                        role="author"
                        settings={{ mode: "editable", showOptions: true, user: officer }}
                    />
                </div>
                <div className="d-flex flex-column" style={{ width: 420, flexShrink: 0, gap: "1rem" }}>
                    <MigrationPanel saved={held} opened={opened} />
                    <AuditLog kinds={["form-loaded", "report-migrated", "saved", "comment-resolved", "comment-reopened"]} />
                </div>
            </div>
        </div>
    );
}
