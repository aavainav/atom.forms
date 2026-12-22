import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { IFormCatalogService } from "@forms/catalog";
import { IFormIdentity } from "@forms/core";
import { IReportEditorDataManager, ReportEditor } from "@forms/report-editor";

import { setup } from "../../report-editor-setup";
import { fry } from "../../example-actors";
import { clearExampleData, createExampleDataManager } from "../../example-data";
import FormSettingsPanel, { IFormSettingDefault, ISettingsCall } from "./form-settings-panel";

const demoForms: ReadonlyArray<Required<IFormIdentity>> = [
    { name: "Demo Citation", version: "1.0" },
    { name: "Demo Crash Report", version: "2026-10" },
    { name: "Demo Warning", version: "1.0" }
];

/** Demonstrates the `formSettings` store:a switch for each of the form's settings, playing the agency, laid over the form's defaults as the report opens. */
export default function FormSettingsDemoPage(): React.JSX.Element {
    const [, setSearchParams] = useSearchParams();
    const [identity, setIdentity] = useState<Required<IFormIdentity>>(demoForms[0]);
    const [defaults, setDefaults] = useState<ReadonlyArray<IFormSettingDefault> | undefined>();
    const [changes, setChanges] = useState<Readonly<Record<string, boolean>>>({});
    const [loads, setLoads] = useState<number>(0);
    const [calls, setCalls] = useState<ReadonlyArray<ISettingsCall>>([]);

    // the switches come from the form itself: its own default for every on/off setting it has
    useEffect(() => {
        let isCurrent = true;
        setDefaults(undefined);

        setup.get<IFormCatalogService>(IFormCatalogService).get(identity)
            .then(item => {
                const entries = Object.entries(new item.ctor().settings).flatMap(([key, value]) => typeof value === "boolean" ? [{ key, value }] : []);

                if (isCurrent) {
                    setDefaults(entries);
                }
            })
            // the report beside it says why the form couldn't be opened
            .catch(() => undefined);

        return () => { isCurrent = false; };
    }, [identity]);

    const dataManager = useMemo<IReportEditorDataManager | undefined>(() => {
        // opens on the full record, which gives the citation two violations, so its second page shows the lock
        const host = createExampleDataManager(identity, new URLSearchParams({ record: "full" }), setSearchParams);

        return host && {
            ...host,
            formSettings: {
                // only what the agency changed, as JSON from its server, checked by the form
                read: async form => {
                    const answered = JSON.stringify(changes);

                    setCalls(current => [{ answered, at: Date.now(), form: form.name, id: current.length, type: form.type }, ...current]);
                    return JSON.parse(answered);
                }
            }
        };
    }, [identity, changes, loads]);

    return (
        <div className="d-flex align-items-start" style={{ gap: "1rem" }}>
            <div className="flex-grow-1" style={{ minWidth: 0 }}>
                {/* a report takes its settings as it opens, so a change opens it again */}
                <ReportEditor
                    key={`${identity.name}:${JSON.stringify(changes)}:${loads}`}
                    setup={setup}
                    identity={identity}
                    dataManager={dataManager}
                    role="author"
                    settings={{ showOptions: true, user: fry }}
                />
            </div>
            <div style={{ width: 380, flexShrink: 0 }}>
                <FormSettingsPanel
                    calls={calls}
                    forms={demoForms}
                    identity={identity}
                    settings={defaults?.map(({ key, value }) => ({ key, isDefault: !(key in changes), value: changes[key] ?? value }))}
                    onClear={() => setCalls([])}
                    onFormChange={next => {
                        setIdentity(next);
                        setChanges({});
                    }}
                    onSettingChange={(key, value) => setChanges(current => {
                        const { [key]: _, ...rest } = current;
                        // back at the form's default, the agency no longer sends it
                        return value === defaults?.find(entry => entry.key === key)?.value ? rest : { ...rest, [key]: value };
                    })}
                    onStartOver={() => {
                        clearExampleData(identity);
                        setLoads(current => current + 1);
                    }}
                />
            </div>
        </div>
    );
}
