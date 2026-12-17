import React from "react";
import { IFormIdentity, FButton, FormType } from "@forms/core";

/** One of the form's on/off settings, with its default. */
export interface IFormSettingDefault {
    /** The setting's name, as the form's settings hold it. */
    readonly key: string;
    /** The form's own default. */
    readonly value: boolean;
}

/** A setting as the panel shows it: where it stands, and whether that's the form's own default. */
export interface IShownSetting {
    /** Whether it stands at the form's default, so the agency sends nothing for it. */
    readonly isDefault: boolean;
    /** The setting's name, as the form's settings hold it. */
    readonly key: string;
    /** Where it stands. */
    readonly value: boolean;
}

/** One time the report editor asked the host for a form's settings, and what the host answered. */
export interface ISettingsCall {
    /** What the host answered, as the agency's server sent it. */
    readonly answered: string;
    /** When it was asked, in milliseconds since the epoch. */
    readonly at: number;
    /** The form it was asked about. */
    readonly form: string;
    /** Tells calls apart in the list. */
    readonly id: number;
    /** The form's type. */
    readonly type: FormType;
}

interface IFormSettingsPanelProps {
    /** Every time the host was asked, newest first. */
    readonly calls: ReadonlyArray<ISettingsCall>;
    /** The forms the page can show. */
    readonly forms: ReadonlyArray<Required<IFormIdentity>>;
    /** The form shown. */
    readonly identity: Required<IFormIdentity>;
    /** The form's settings, or undefined while it loads. */
    readonly settings: ReadonlyArray<IShownSetting> | undefined;
    /** Empties the list of calls. */
    readonly onClear: () => void;
    /** Shows another form. */
    readonly onFormChange: (identity: Required<IFormIdentity>) => void;
    /** Turns a setting on or off. */
    readonly onSettingChange: (key: string, value: boolean) => void;
    /** Forgets the saved report and opens the record again. */
    readonly onStartOver: () => void;
}

/** "lockAdditionalPages" as a person reads it: "Lock additional pages". */
function describeSetting(key: string): string {
    const words = key.replace(/([A-Z])/g, " $1").toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The agency's side: which form, a switch for each of its settings, and every time the report editor asked the host for them. */
export default function FormSettingsPanel(props: IFormSettingsPanelProps): React.JSX.Element {
    const { calls, forms, identity, settings } = props;

    return (
        <div className="mb-3">
            <label className="small fw-semibold mb-1" htmlFor="form-settings-form">Form</label>
            <div className="d-flex mb-3" style={{ gap: "0.5rem" }}>
                <select id="form-settings-form" className="form-select form-select-sm" value={identity.name} onChange={e => props.onFormChange(forms.find(form => form.name === e.target.value)!)}>
                    {forms.map(form => <option key={form.name} value={form.name}>{form.name}</option>)}
                </select>
                <FButton id="form-settings-start-over" type="button" size="small" variant="outline-secondary" text="Start over" onClick={props.onStartOver} />
            </div>

            <div className="small fw-semibold mb-1">Agency settings</div>
            <div id="form-settings-switches" className="mb-1">
                {settings === undefined && <span className="small text-muted">Loading...</span>}
                {settings?.length === 0 && <span className="small text-muted">This form has no settings yet.</span>}
                {settings?.map(({ isDefault, key, value }) => (
                    <div key={key} className="form-check form-switch">
                        <input id={`form-settings-${key}`} className="form-check-input" type="checkbox" checked={value} onChange={e => props.onSettingChange(key, e.target.checked)} />
                        <label className="form-check-label small" htmlFor={`form-settings-${key}`}>
                            {describeSetting(key)}
                            <span className="text-muted ms-2">{isDefault ? "default" : "changed"}</span>
                        </label>
                    </div>
                ))}
            </div>
            <div className="small text-muted mb-3">A change opens the report again: a report takes its settings as it opens.</div>

            <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="small fw-semibold">
                    Asked for settings
                    <span className="badge text-bg-light fw-normal ms-2">{calls.length}</span>
                </span>
                <FButton id="form-settings-clear" size="small" variant="outline-secondary" text="Clear" disabled={!calls.length} onClick={props.onClear} />
            </div>
            <div id="form-settings-calls" className="border rounded p-2 small">
                {calls.length === 0
                    ? <span className="text-muted">None yet.</span>
                    : calls.map(call => (
                        <div key={call.id} className="mb-1">
                            <div className="d-flex justify-content-between">
                                <span>{call.form} <span className="text-muted">({call.type})</span></span>
                                <span className="text-muted">{new Date(call.at).toLocaleTimeString()}</span>
                            </div>
                            <code>{call.answered}</code>
                        </div>
                    ))}
            </div>
        </div>
    );
}
