import React, { useEffect, useMemo, useRef, useState } from "react";
import { AuditRecord, IReportEditorDataManager, IReviewComment, ReportEditor } from "@forms/report-editor";

import { assistant, setup } from "../../report-editor-setup";
import AssistantReadingLog from "./assistant-reading-log";
import { hermes } from "../../example-actors";
import { createExampleDataManager } from "../../example-data";
import { IAssistantReading, SandboxAssistantKind } from "../../forms/sandbox-report-assistant";

const identity = { name: "Demo Crash Report", version: "2026-10" };

/** Demonstrates the assistant: the demo crash, submitted and opened by the reviewer, beside what the host's assistant was sent and answered. */
export default function AssistantDemoPage(): React.JSX.Element {
    const [kind, setKind] = useState<SandboxAssistantKind>(assistant.kind);
    const [readings, setReadings] = useState<ReadonlyArray<IAssistantReading>>([]);
    // bumped to open the report again unread, since it is read once per revision
    const [session, setSession] = useState(0);

    // stand in for the host's database; the audit history is what says it was read
    const audit = useRef<ReadonlyArray<AuditRecord>>([]);
    const comments = useRef<ReadonlyArray<IReviewComment>>([]);

    // the assistant is the app's, so the page puts back the one it found
    useEffect(() => {
        const found = assistant.kind;
        const listener = assistant.onReading(reading => setReadings(current => current.some(kept => kept.id === reading.id)
            ? current.map(kept => kept.id === reading.id ? reading : kept)
            : [reading, ...current]));

        return () => {
            listener.remove();
            assistant.use(found);
        };
    }, []);

    const dataManager = useMemo((): IReportEditorDataManager | undefined => {
        const host = createExampleDataManager(identity, new URLSearchParams({ record: "full" }), () => undefined);

        return host && {
            ...host,
            // nothing is saved: approving or rejecting here leaves the demo crash's own route alone
            record: {
                // submitted, so the reviewer opens it in review, which is when the assistant reads it
                read: async reason => {
                    const result = await host.record.read(reason);

                    return result && { ...result, audit: audit.current, comments: comments.current, status: "inReview" };
                }
            },
            audit: {
                // append-only: the records are new to the host, matched by id
                write: async records => {
                    const known = new Set(audit.current.map(kept => kept.id));

                    audit.current = [...audit.current, ...records.filter(added => !known.has(added.id))];
                }
            },
            comments: {
                write: async next => {
                    comments.current = next;
                }
            }
        };
    }, [session]);

    /** Opens the report again with nothing kept, so it is read again. */
    const startOver = (): void => {
        audit.current = [];
        comments.current = [];
        setSession(current => current + 1);
    };

    const changeKind = (next: SandboxAssistantKind): void => {
        assistant.use(next);
        setKind(next);
        startOver();
    };

    return (
        <div className="d-flex align-items-start" style={{ gap: "1rem" }}>
            <div className="flex-grow-1" style={{ minWidth: 0 }}>
                <ReportEditor
                    key={session}
                    setup={setup}
                    identity={identity}
                    dataManager={dataManager}
                    role="reviewer"
                    settings={{ mode: "reviewable", showOptions: true, user: hermes }}
                />
            </div>
            <div style={{ width: 420, flexShrink: 0 }}>
                <AssistantReadingLog kind={kind} readings={readings} onClear={() => setReadings([])} onKindChange={changeKind} onStartOver={startOver} />
            </div>
        </div>
    );
}
