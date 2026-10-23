import React from "react";
import { FButton, FListGroup, FListGroupItem } from "@forms/core";

/** What the host does with the next save: keeps it, finds a number in use, refuses it with its own reason, or can't be reached. */
export type NextSave = "fail" | "host" | "in-use" | "keep";

/** Where a number the host dealt stands. */
export type NumberState = "dealt" | "in use" | "released" | "saved";

/** One call the report viewer made on the host. */
export interface IHostCall {
    /** What the host answered. */
    readonly answered: string;
    /** What it was asked: the page a number is for, the number released, or the numbers a save holds. */
    readonly asked: string;
    /** When it was made, in milliseconds since the epoch. */
    readonly at: number;
    /** Which of the host's methods was called. */
    readonly call: "assignNumber" | "releaseNumber" | "write";
    /** Tells calls apart in the list. */
    readonly id: number;
    /** Whether the host refused or failed it. */
    readonly isRefused: boolean;
}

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

interface INumbersHostPanelProps {
    /** Whether the host has run out of numbers, so every one asked for is refused. */
    readonly areNumbersOut: boolean;
    /** Every call made on the host, newest first. */
    readonly calls: ReadonlyArray<IHostCall>;
    /** Whether the host refuses every release. */
    readonly doReleasesFail: boolean;
    /** What the host says when it refuses a save with its own reason. */
    readonly hostMessage: string;
    /** What the host does with the next save. */
    readonly nextSave: NextSave;
    /** Each number the host dealt, and where it stands. */
    readonly numbers: ReadonlyMap<string, NumberState>;
    /** Turns running out of numbers on or off. */
    readonly onAreNumbersOutChange: (areOut: boolean) => void;
    /** Empties the call list. */
    readonly onClearCalls: () => void;
    /** Turns failing releases on or off. */
    readonly onDoReleasesFailChange: (doFail: boolean) => void;
    /** Changes what the host says when it refuses a save. */
    readonly onHostMessageChange: (message: string) => void;
    /** Changes what the host does with the next save. */
    readonly onNextSaveChange: (nextSave: NextSave) => void;
    /** Opens the report again: the saved one, or a new one. */
    readonly onReopen: () => void;
    /** Forgets the saved report and starts a new one. */
    readonly onStartOver: () => void;
}

/** What the host does with numbers and saves, each number it dealt, and the calls the report viewer made on it. */
export default function NumbersHostPanel(props: INumbersHostPanelProps): React.JSX.Element {
    const { areNumbersOut, calls, doReleasesFail, hostMessage, nextSave, numbers } = props;

    return (
        <div className="mb-3">
            <h6 className="mb-2">The host</h6>
            <div className="form-check form-switch mb-1">
                <input id="numbers-demo-out" className="form-check-input" type="checkbox" checked={areNumbersOut} onChange={e => props.onAreNumbersOutChange(e.target.checked)} />
                <label className="form-check-label" htmlFor="numbers-demo-out">Out of numbers</label>
            </div>
            <div className="form-check form-switch mb-2">
                <input id="numbers-demo-releases" className="form-check-input" type="checkbox" checked={doReleasesFail} onChange={e => props.onDoReleasesFailChange(e.target.checked)} />
                <label className="form-check-label" htmlFor="numbers-demo-releases">Releases fail</label>
            </div>
            <label className="form-label small mb-1" htmlFor="numbers-demo-next-save">The next save</label>
            <select id="numbers-demo-next-save" className="form-select form-select-sm mb-2" value={nextSave} onChange={e => props.onNextSaveChange(e.target.value as NextSave)}>
                {nextSaveChoices.map(({ label, value }) => <option key={value} value={value}>{label}</option>)}
            </select>
            {nextSave === "host" && (
                <input id="numbers-demo-host-message" className="form-control form-control-sm mb-2" value={hostMessage} onChange={e => props.onHostMessageChange(e.target.value)} />
            )}
            <div className="d-flex mb-3" style={{ gap: "0.5rem" }}>
                <FButton id="numbers-demo-reopen" type="button" size="small" variant="outline-primary" text="Close and reopen" onClick={props.onReopen} />
                <FButton id="numbers-demo-start-over" type="button" size="small" variant="outline-secondary" text="Start over" onClick={props.onStartOver} />
            </div>

            <div className="small fw-semibold mb-1">Numbers dealt</div>
            <div id="numbers-demo-numbers" className="border rounded p-2 small mb-3">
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
