import React from "react";
import { FButton, FCode, FListGroup, FListGroupItem } from "@forms/core";
import { IReportTranscript } from "@forms/report-viewer";

import { IAssistantReading, SandboxAssistantKind } from "../../forms/sandbox-report-assistant";

/** An assistant the page offers. */
interface IKindOption {
    /** What it is and what it costs. */
    readonly description: string;
    /** Its name in the select. */
    readonly label: string;
}

const kinds: Record<SandboxAssistantKind, IKindOption> = {
    claude: { description: "Claude, through the dev server: needs Console credits, and the sign-in in the terminal that runs it.", label: "Claude" },
    fake: { description: "Made-up suggestions on the report's own boxes, after 1.5s. No model, no cost.", label: "Fake" }
};

interface IAssistantReadingLogProps {
    /** Which assistant reads the report next. */
    readonly kind: SandboxAssistantKind;
    /** Every reading, newest first. */
    readonly readings: ReadonlyArray<IAssistantReading>;

    /** Forgets the readings listed. */
    onClear: () => void;
    /** Another assistant was chosen. */
    onKindChange: (kind: SandboxAssistantKind) => void;
    /** Opens the report again, unread. */
    onStartOver: () => void;
}

/** Where a box sits and what it's called, as the transcript names it. */
function describeBox(transcript: IReportTranscript, key: string): string {
    const field = transcript.fields.find(candidate => candidate.key === key);

    return field ? `${field.location} › ${field.label}` : `${key}, a box the report doesn't have`;
}

/** Lists each time the assistant read the report: what it found, and what the host sent it. */
export default function AssistantReadingLog({ kind, readings, onClear, onKindChange, onStartOver }: IAssistantReadingLogProps): React.JSX.Element {
    return (
        <div className="position-sticky" style={{ top: "1rem" }}>
            <div className="d-flex align-items-end mb-2" style={{ gap: "0.5rem" }}>
                <div className="flex-grow-1">
                    <label className="form-label" htmlFor="assistant-demo-kind">Assistant</label>
                    <select id="assistant-demo-kind" className="form-select" value={kind} onChange={(e) => onKindChange(e.target.value as SandboxAssistantKind)}>
                        {(Object.keys(kinds) as Array<SandboxAssistantKind>).map(key => <option key={key} value={key}>{kinds[key].label}</option>)}
                    </select>
                </div>
                <button id="assistant-demo-start-over" type="button" className="btn btn-outline-secondary" onClick={onStartOver}>Start over</button>
            </div>
            <p id="assistant-demo-description" className="text-muted small">{kinds[kind].description} It reads the report once per submission, as the reviewer opens it; its suggestions are in the review panel.</p>
            <div className="d-flex justify-content-between align-items-center mb-1">
                <h6 className="mb-0">Readings <span className="badge text-bg-light fw-normal ms-2">{readings.length}</span></h6>
                <FButton id="assistant-demo-clear" size="small" variant="outline-secondary" text="Clear" disabled={!readings.length} onClick={onClear} />
            </div>
            <div id="assistant-demo-readings" style={{ maxHeight: "calc(100vh - 14rem)", overflowY: "auto" }}>
                {readings.length === 0 && <div className="text-muted small">None yet.</div>}
                <FListGroup>
                    {readings.map(({ at, error, findings, id, kind: readBy, transcript }) => {
                        const filled = transcript.fields.filter(field => field.value !== "");

                        return (
                            <FListGroupItem key={id}>
                                <div className="small fw-bold">
                                    {kinds[readBy].label}, {new Date(at).toLocaleTimeString()}: {error ? "failed" : findings ? `${findings.length} suggestion(s)` : "reading..."}
                                </div>
                                {error && <div className="small text-danger">{error}</div>}
                                {findings?.map((finding, index) => (
                                    <div key={index} className="small mt-2">
                                        <div>{finding.message}</div>
                                        <div className="text-muted">{finding.fieldKeys.length ? finding.fieldKeys.map(key => describeBox(transcript, key)).join("; ") : "The report as a whole"}</div>
                                    </div>
                                ))}
                                <details className="small mt-2">
                                    <summary>Sent {filled.length} filled of {transcript.fields.length} boxes</summary>
                                    <table className="table table-sm mb-1">
                                        <tbody>
                                            {filled.map(field => <tr key={field.key}><td>{field.key}</td><td>{field.location} › {field.label}</td><td>{field.value}</td></tr>)}
                                        </tbody>
                                    </table>
                                </details>
                                <details className="small">
                                    <summary>As sent (JSON)</summary>
                                    <FCode>{JSON.stringify(transcript, null, 2)}</FCode>
                                </details>
                            </FListGroupItem>
                        );
                    })}
                </FListGroup>
            </div>
        </div>
    );
}
