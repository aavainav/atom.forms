import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { FButton } from "@forms/core";
import { IReportEditorComponent, IReportEditorDataManager, AuditRecord, ReportEditor } from "@forms/report-editor";

import { setup } from "../../report-editor-setup";
import SnapshotStorePanel, { IStoreCall } from "./snapshot-store-panel";
import AuditLog from "../audit/audit-log";
import { fry } from "../../example-actors";
import { clearExampleData, createExampleDataManager } from "../../example-data";

const identity = { name: "S438 Citation", version: "1.0" };

/** The report the demo opens: the S438 the host holds, or what was saved over it since. */
const heldParams = new URLSearchParams({ record: "held" });

/** The ages a host might keep a snapshot for: one short enough to watch expire, the recommended one, and none. */
const maxAges: ReadonlyArray<{ readonly label: string; readonly value: number }> = [
    { label: "30 seconds", value: 30 * 1000 },
    { label: "2 minutes", value: 2 * 60 * 1000 },
    { label: "72 hours (recommended)", value: 72 * 60 * 60 * 1000 },
    { label: "Never (Infinity)", value: Infinity }
];

/** The records that say what became of a snapshot, and of the report it was kept for. */
const sessionKinds: ReadonlyArray<AuditRecord["kind"]> = ["form-closed", "saved", "session-discarded", "session-restored"];

/** Where the demo keeps when the store last wrote, beside the snapshot, so a reload still knows its age. */
const writtenAtKey = "example-data:snapshot-demo:written-at";

/** When the store last wrote a snapshot, if it still holds one. */
function readWrittenAt(): number | undefined {
    const stored = sessionStorage.getItem(writtenAtKey);
    return stored ? Number(stored) : undefined;
}

/** Notes when the store wrote, or that it holds nothing. */
function writeWrittenAt(at: number | undefined): void {
    if (at === undefined) {
        sessionStorage.removeItem(writtenAtKey);
    } else {
        sessionStorage.setItem(writtenAtKey, String(at));
    }
}

/** Demonstrates session snapshots: kept as the officer works, offered on reopening, expired past the host's `maxAge`, out of date once saved elsewhere, and cleared by a save, a discard or signing out. */
export default function SnapshotsDemoPage(): React.JSX.Element {
    const [, setSearchParams] = useSearchParams();
    const [calls, setCalls] = useState<ReadonlyArray<IStoreCall>>([]);
    const [isSignedOut, setIsSignedOut] = useState(false);
    const [maxAge, setMaxAge] = useState(maxAges[2].value);
    const [session, setSession] = useState(0);
    const [writtenAt, setWrittenAt] = useState(readWrittenAt);
    const nextCallId = useRef(0);
    const reportEditorRef = useRef<IReportEditorComponent>(null);

    const logCall = useCallback((call: IStoreCall["call"], detail?: string) => {
        setCalls(current => [{ at: Date.now(), call, detail, id: nextCallId.current++ }, ...current]);
    }, []);

    const noteWritten = useCallback((at: number | undefined) => {
        writeWrittenAt(at);
        setWrittenAt(at);
    }, []);

    // the sandbox's own store, with the age chosen here, and every call it is asked to make logged
    const dataManager = useMemo((): IReportEditorDataManager | undefined => {
        const manager = createExampleDataManager(identity, heldParams, setSearchParams);
        const store = manager?.snapshots;

        if (!manager || !store) {
            return undefined;
        }

        return {
            ...manager,
            snapshots: {
                maxAge,
                delete: async () => {
                    await store.delete();
                    noteWritten(undefined);
                    logCall("delete");
                },
                getKey: store.getKey,
                read: async () => {
                    const text = await store.read();
                    logCall("read", text ? `${text.length} characters, encrypted` : "nothing kept");
                    return text;
                },
                write: async text => {
                    await store.write(text);
                    noteWritten(Date.now());
                    logCall("write", `${text.length} characters, encrypted`);
                }
            }
        };
    }, [logCall, maxAge, noteWritten, setSearchParams]);

    /** Opens the report again, as a crash, a closed tab or a reload would: nothing is discarded on the way. */
    const reopen = (): void => setSession(current => current + 1);

    /** Saves the report from somewhere else -- another device, a reviewer -- so it moves on a revision under the open one. */
    const saveElsewhere = async (): Promise<void> => {
        const result = await dataManager?.record.read("open");

        if (result) {
            await dataManager?.record.write?.({ ...result.data, revision: (result.data.revision ?? 0) + 1 });
        }
    };

    // signing out clears what the host kept, once the report editor has gone and can write nothing more
    useEffect(() => {
        if (isSignedOut) {
            void dataManager?.snapshots?.delete();
        }
    }, [dataManager, isSignedOut]);

    const signIn = (): void => {
        setIsSignedOut(false);
        reopen();
    };

    /** Puts the report back as the host holds it, with nothing saved over it and nothing kept. */
    const startOver = (): void => {
        clearExampleData(identity);
        noteWritten(undefined);
        setCalls([]);
        setIsSignedOut(false);
        reopen();
    };

    return (
        <div className="d-flex flex-column">
            <div className="d-flex align-items-end flex-wrap mb-3" style={{ gap: "1rem" }}>
                <div>
                    <label className="form-label" htmlFor="snapshots-demo-max-age">The host keeps a snapshot for</label>
                    <select id="snapshots-demo-max-age" className="form-select" value={maxAge} onChange={e => setMaxAge(Number(e.target.value))}>
                        {maxAges.map(({ label, value }) => <option key={label} value={value}>{label}</option>)}
                    </select>
                </div>
                <FButton type="button" id="snapshots-demo-reopen" variant="outline-primary" text="Close and reopen" disabled={isSignedOut} onClick={reopen} />
                <FButton type="button" id="snapshots-demo-save-elsewhere" variant="outline-secondary" text="Another device saves" disabled={isSignedOut} onClick={saveElsewhere} />
                <FButton type="button" id="snapshots-demo-discard" variant="outline-secondary" text="Discard changes" disabled={isSignedOut} onClick={() => reportEditorRef.current?.discardChanges()} />
                {isSignedOut
                    ? <FButton type="button" id="snapshots-demo-sign-in" variant="outline-primary" text="Sign back in" onClick={signIn} />
                    : <FButton type="button" id="snapshots-demo-sign-out" variant="outline-secondary" text="Sign out" onClick={() => setIsSignedOut(true)} />}
                <FButton type="button" id="snapshots-demo-start-over" variant="outline-secondary" text="Start over" onClick={startOver} />
            </div>
            <div className="text-muted mb-3">
                Change a field and wait a few seconds: the store writes the report as you left it. <strong>Close and reopen</strong> stands
                in for a crash or a closed tab, and offers it back -- resume it, or discard it from the prompt. Pick 30 seconds and
                wait it out before reopening to see it expire; <strong>Another device saves</strong>, then reopen, to see it out of
                date. Saving from the header, <strong>Discard changes</strong> (a host's own prompt answered) and signing out each
                clear it. The age chosen applies the next time the report opens.
            </div>
            <div className="d-flex align-items-start" style={{ gap: "1rem" }}>
                <div className="flex-grow-1" style={{ minWidth: 0 }}>
                    {isSignedOut
                        ? <div id="snapshots-demo-signed-out" className="border rounded p-4 text-muted">Signed out. The host cleared its snapshots as the officer signed out, so signing back in offers nothing to resume.</div>
                        : (
                            // keyed so that reopening reads the report, and the snapshot, as a host opening it does
                            <ReportEditor
                                key={session}
                                setup={setup}
                                ref={reportEditorRef}
                                identity={identity}
                                dataManager={dataManager}
                                role="author"
                                settings={{ optionRules: { "report-data": { enabled: true } }, showOptions: true, user: fry }}
                            />
                        )}
                </div>
                <div style={{ width: 380, flexShrink: 0 }}>
                    <SnapshotStorePanel calls={calls} maxAge={maxAge} onClear={() => setCalls([])} writtenAt={writtenAt} />
                    <AuditLog kinds={sessionKinds} />
                </div>
            </div>
        </div>
    );
}
