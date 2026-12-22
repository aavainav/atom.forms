import React from "react";
import { FButton, FListGroup, FListGroupItem } from "@forms/core";

/** A way the host can fail, switched on and off on the page. */
export type HostFailure =
    | "audit-write"
    | "numbers"
    | "preferences-read"
    | "preferences-write"
    | "preset-delete"
    | "preset-write"
    | "presets-read"
    | "read"
    | "release"
    | "snapshot-key"
    | "snapshot-write";

/** What the host does with the next save: keeps it, finds a number in use, refuses it with its own reason, or can't be reached. */
export type NextSave = "fail" | "host" | "in-use" | "keep";

/** Where a number the host dealt stands. */
export type NumberState = "dealt" | "in use" | "released" | "saved";

/** How long a save takes while slow saves are on. */
export const slowSaveSeconds = 3;

/** One call the report editor made on the host. */
export interface IHostCall {
    /** What the host answered. */
    readonly answered: string;
    /** What it was asked. */
    readonly asked: string;
    /** When it was made, in milliseconds since the epoch. */
    readonly at: number;
    /** Which of the host's methods was called, such as `numbers.assign` or `preferences.write`. */
    readonly call: string;
    /** Tells calls apart in the list. */
    readonly id: number;
    /** Whether the host refused or failed it. */
    readonly isRefused: boolean;
}

/** One failure's switch. */
interface IFailureSwitch {
    /** The failure it switches. */
    readonly failure: HostFailure;
    /** What the switch says. */
    readonly label: string;
}

/** Switches shown together, under a heading saying when they bite. */
interface IFailureGroup {
    /** The group's switches, in the order shown. */
    readonly switches: ReadonlyArray<IFailureSwitch>;
    /** The heading, saying when its failures show. */
    readonly title: string;
}

const failureGroups: ReadonlyArray<IFailureGroup> = [
    {
        title: "Opening (on Close and reopen)",
        switches: [
            { failure: "read", label: "The report can't be read" },
            { failure: "snapshot-key", label: "The snapshot key is unavailable" },
            { failure: "preferences-read", label: "Preferences can't be read" }
        ]
    },
    {
        title: "Numbers",
        switches: [
            { failure: "numbers", label: "Out of numbers" },
            { failure: "release", label: "Releases fail" }
        ]
    },
    {
        title: "Writing in the background",
        switches: [
            { failure: "audit-write", label: "The audit history can't be kept" },
            { failure: "preferences-write", label: "Preferences can't be kept" },
            { failure: "snapshot-write", label: "The report as left can't be kept" }
        ]
    },
    {
        title: "Presets",
        switches: [
            { failure: "presets-read", label: "Presets can't be listed" },
            { failure: "preset-write", label: "A preset can't be saved" },
            { failure: "preset-delete", label: "A preset can't be deleted" }
        ]
    }
];

/** One choice of what the next save does. */
interface INextSaveChoice {
    /** What the choice is called in the select. */
    readonly label: string;
    /** What the host does. */
    readonly value: NextSave;
}

const nextSaveChoices: ReadonlyArray<INextSaveChoice> = [
    { label: "Keeps it", value: "keep" },
    { label: "Finds a number in use", value: "in-use" },
    { label: "Refuses it, with its own reason", value: "host" },
    { label: "Can't be reached", value: "fail" }
];

/** The badge colour each state of a number is shown in. */
const stateColours: Record<NumberState, string> = {
    dealt: "primary",
    "in use": "danger",
    released: "secondary",
    saved: "success"
};

interface IHostFailuresPanelProps {
    /** Every call made on the host, newest first. */
    readonly calls: ReadonlyArray<IHostCall>;
    /** The failures switched on. */
    readonly failures: ReadonlySet<HostFailure>;
    /** What the host says when it refuses a save with its own reason. */
    readonly hostMessage: string;
    /** Whether every save takes a few seconds, as on a slow connection. */
    readonly isSlowSave: boolean;
    /** What the host does with the next save. */
    readonly nextSave: NextSave;
    /** Each number the host dealt, and where it stands. */
    readonly numbers: ReadonlyMap<string, NumberState>;
    /** Empties the call list. */
    readonly onClearCalls: () => void;
    /** Switches a failure on or off. */
    readonly onFailureChange: (failure: HostFailure, isOn: boolean) => void;
    /** Changes what the host says when it refuses a save. */
    readonly onHostMessageChange: (message: string) => void;
    /** Changes what the host does with the next save. */
    readonly onNextSaveChange: (nextSave: NextSave) => void;
    /** Opens a form the catalog doesn't hold, to see a report that can't be opened. */
    readonly onOpenUnregistered: () => void;
    /** Opens the report again: the saved one, or a new one. */
    readonly onReopen: () => void;
    /** Switches slow saves on or off. */
    readonly onSlowSaveChange: (isSlow: boolean) => void;
    /** Forgets the saved report and starts a new one. */
    readonly onStartOver: () => void;
}

/** The ways the host can fail, switched on and off; what the next save does; each number dealt; and the calls made on the host. */
export default function HostFailuresPanel(props: IHostFailuresPanelProps): React.JSX.Element {
    const { calls, failures, hostMessage, isSlowSave, nextSave, numbers } = props;

    return (
        <div className="mb-3">
            <div className="d-flex flex-wrap mb-3" style={{ gap: "0.5rem" }}>
                <FButton id="host-failures-reopen" type="button" size="small" variant="outline-primary" text="Close and reopen" onClick={props.onReopen} />
                <FButton id="host-failures-start-over" type="button" size="small" variant="outline-secondary" text="Start over" onClick={props.onStartOver} />
                <FButton id="host-failures-unregistered" type="button" size="small" variant="outline-secondary" text="Open a form that isn't registered" onClick={props.onOpenUnregistered} />
            </div>

            {failureGroups.map(({ switches, title }) => (
                <div key={title} className="mb-2">
                    <div className="small fw-semibold mb-1">{title}</div>
                    {switches.map(({ failure, label }) => (
                        <div key={failure} className="form-check form-switch">
                            <input id={`host-failures-${failure}`} className="form-check-input" type="checkbox" checked={failures.has(failure)} onChange={e => props.onFailureChange(failure, e.target.checked)} />
                            <label className="form-check-label small" htmlFor={`host-failures-${failure}`}>{label}</label>
                        </div>
                    ))}
                </div>
            ))}

            <label className="small fw-semibold mb-1" htmlFor="host-failures-next-save">Saving: the next save</label>
            <select id="host-failures-next-save" className="form-select form-select-sm mb-2" value={nextSave} onChange={e => props.onNextSaveChange(e.target.value as NextSave)}>
                {nextSaveChoices.map(({ label, value }) => <option key={value} value={value}>{label}</option>)}
            </select>
            {nextSave === "host" && (
                <input id="host-failures-host-message" className="form-control form-control-sm mb-2" value={hostMessage} onChange={e => props.onHostMessageChange(e.target.value)} />
            )}
            <div className="form-check form-switch mb-2">
                <input id="host-failures-slow-save" className="form-check-input" type="checkbox" checked={isSlowSave} onChange={e => props.onSlowSaveChange(e.target.checked)} />
                <label className="form-check-label small" htmlFor="host-failures-slow-save">Every save takes {slowSaveSeconds} seconds</label>
            </div>

            <div className="small fw-semibold mb-1 mt-3">Numbers dealt</div>
            <div id="host-failures-numbers" className="border rounded p-2 small mb-3">
                {numbers.size === 0
                    ? <span className="text-muted">None yet.</span>
                    : Array.from(numbers).map(([number, state]) => (
                        <div key={number} className="d-flex justify-content-between">
                            <span className="font-monospace">{number}</span>
                            <span className={`badge text-bg-${stateColours[state]}`}>{state}</span>
                        </div>
                    ))}
            </div>

            <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="small fw-semibold">
                    Host calls
                    <span className="badge text-bg-light fw-normal ms-2">{calls.length}</span>
                </span>
                <FButton size="small" variant="outline-secondary" text="Clear" disabled={!calls.length} onClick={props.onClearCalls} />
            </div>
            <div style={{ maxHeight: "14rem", overflowY: "auto" }}>
                {calls.length === 0 && <div className="text-muted small">No calls yet.</div>}
                <FListGroup>
                    {calls.map(({ answered, asked, at, call, id, isRefused }) => (
                        <FListGroupItem key={id}>
                            <div className="d-flex justify-content-between align-items-center small">
                                <span>
                                    <span className={`badge text-bg-${isRefused ? "danger" : "primary"} me-2`}>{call}</span>
                                    {asked}: {answered}
                                </span>
                                <span className="text-muted font-monospace">{new Date(at).toLocaleTimeString()}</span>
                            </div>
                        </FListGroupItem>
                    ))}
                </FListGroup>
            </div>
        </div>
    );
}
