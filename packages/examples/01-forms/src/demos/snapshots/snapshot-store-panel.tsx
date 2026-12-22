import React, { useEffect, useState } from "react";
import { FButton, FListGroup, FListGroupItem } from "@forms/core";

/** One call the report editor made on the host's snapshot store. */
export interface IStoreCall {
    readonly at: number;
    readonly call: "delete" | "read" | "write";
    readonly detail?: string;
    readonly id: number;
}

/** The badge colour each call is shown in. */
const callColours: Record<IStoreCall["call"], string> = {
    delete: "danger",
    read: "secondary",
    write: "primary"
};

/** Says a span of time the way a person would: "45s", "2m 05s", "71h 59m". */
export function formatDuration(ms: number): string {
    const seconds = Math.max(0, Math.round(ms / 1000));

    if (seconds < 60) {
        return `${seconds}s`;
    }

    if (seconds < 60 * 60) {
        return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, "0")}s`;
    }

    return `${Math.floor(seconds / 3600)}h ${String(Math.floor(seconds / 60) % 60).padStart(2, "0")}m`;
}

interface ISnapshotStorePanelProps {
    /** Every call made on the store, newest first. */
    readonly calls: ReadonlyArray<IStoreCall>;
    /** How long the host keeps a snapshot to resume. */
    readonly maxAge: number;
    readonly onClear: () => void;
    /** When the store last wrote a snapshot, if it holds one. */
    readonly writtenAt?: number;
}

/** What the host's snapshot store holds, how old it is and when it expires, and the calls made on it. */
export default function SnapshotStorePanel({ calls, maxAge, onClear, writtenAt }: ISnapshotStorePanelProps): React.JSX.Element {
    const [now, setNow] = useState(Date.now());

    // the age counts up while there is one to count
    useEffect(() => {
        if (writtenAt === undefined) {
            return;
        }

        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [writtenAt]);

    const age = writtenAt === undefined ? undefined : Math.max(0, now - writtenAt);
    const isExpired = age !== undefined && age > maxAge;

    return (
        <div className="mb-3">
            <h6 className="mb-1">Snapshot store</h6>
            <p className="text-muted small mb-2">The host holds encrypted text it cannot read, so it times the snapshot from when it wrote it.</p>
            <div id="snapshots-demo-status" className="border rounded p-2 small mb-2">
                {age === undefined
                    ? <span className="text-muted">Empty: nothing to resume.</span>
                    : (
                        <>
                            <div><span className="fw-semibold">Holds a snapshot</span>, written {new Date(writtenAt!).toLocaleTimeString()}</div>
                            <div>Age {formatDuration(age)}</div>
                            <div className={isExpired ? "text-danger" : undefined}>
                                {maxAge === Infinity ? "Never expires" : isExpired ? "Expired: it will be discarded when the report opens" : `Expires in about ${formatDuration(maxAge - age)}`}
                            </div>
                        </>
                    )}
            </div>
            <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="small fw-semibold">
                    Store calls
                    <span className="badge text-bg-light fw-normal ms-2">{calls.length}</span>
                </span>
                <FButton size="small" variant="outline-secondary" text="Clear" disabled={!calls.length} onClick={onClear} />
            </div>
            <div style={{ maxHeight: "12rem", overflowY: "auto" }}>
                {calls.length === 0 && <div className="text-muted small">No calls yet.</div>}
                <FListGroup>
                    {calls.map(({ at, call, detail, id }) => (
                        <FListGroupItem key={id}>
                            <div className="d-flex justify-content-between align-items-center small">
                                <span>
                                    <span className={`badge text-bg-${callColours[call]} me-2`}>{call}</span>
                                    {detail}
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
