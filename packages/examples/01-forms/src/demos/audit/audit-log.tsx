import React, { useEffect, useRef, useState } from "react";
import { describeRole, FButton, FCode, FListGroup, FListGroupItem } from "@forms/core";
import { AuditCategory, AuditRecord, AuditTone, IAuditDescriptionService, IAuditService } from "@forms/report-viewer";

import { setup } from "../../report-viewer-setup";

/** How many records the log keeps; the oldest fall off. */
const maxLoggedRecords = 200;

/** The badge colour each category of record is shown in, as the History panel colours its dots. */
const categoryColours: Record<AuditCategory, string> = {
    activity: "secondary",
    changes: "primary",
    checks: "warning",
    review: "info",
    workflow: "success"
};

/** The badge colour a tone gives a record, over its category's. */
const toneColours: Record<AuditTone, string> = {
    negative: "danger",
    positive: "success"
};

interface ILoggedRecord {
    readonly id: number;
    readonly record: AuditRecord;
}

interface IAuditLogProps {
    /** What the log says under its title; defaults to the line about fields. */
    readonly description?: string;
    /** The kinds of record to show. Every kind is shown when it is left out; the kinds not shown are still kept, and come back when it changes. */
    readonly kinds?: ReadonlyArray<AuditRecord["kind"]>;
    /** What the log is headed; defaults to "Audit log". */
    readonly title?: string;
}

/** Lists the records the audit service hands out, newest first, in the words the History panel uses. */
export default function AuditLog({ description = "Records name the fields touched, never what they held.", kinds, title = "Audit log" }: IAuditLogProps = {}): React.JSX.Element {
    const auditService = setup.get<IAuditService>(IAuditService);
    const descriptionService = setup.get<IAuditDescriptionService>(IAuditDescriptionService);
    const [records, setRecords] = useState<ReadonlyArray<ILoggedRecord>>([]);
    const nextId = useRef(0);

    const shown = kinds ? records.filter(({ record }) => kinds.includes(record.kind)) : records;

    useEffect(() => {
        const listener = auditService.onRecord(record => {
            setRecords(current => [{ id: nextId.current++, record }, ...current].slice(0, maxLoggedRecords));
        });

        return () => listener.remove();
    }, [auditService]);

    return (
        <div className="position-sticky" style={{ top: "1rem" }}>
            <div className="d-flex justify-content-between align-items-center mb-1">
                <h6 className="mb-0">
                    {title}
                    <span className="badge text-bg-light fw-normal ms-2">{shown.length}</span>
                </h6>
                <FButton size="small" variant="outline-secondary" text="Clear" disabled={!records.length} onClick={() => setRecords([])} />
            </div>
            <p className="text-muted small">{description}</p>
            <div style={{ maxHeight: "calc(100vh - 9rem)", overflowY: "auto" }}>
                {shown.length === 0 && <div className="text-muted small">{records.length === 0 ? "Nothing recorded yet." : "Nothing of the kinds shown yet."}</div>}
                <FListGroup>
                    {shown.map(({ id, record }) => {
                        const described = descriptionService.describe(record);
                        const colour = !described ? "light" : described.tone ? toneColours[described.tone] : categoryColours[described.category];

                        return (
                            <FListGroupItem key={id}>
                                <div className="d-flex justify-content-between align-items-center">
                                    <span>
                                        <span className={`badge text-bg-${colour}`}>{record.kind}</span>
                                        {/* the History panel leaves these out; this log, being the host's view, lists them */}
                                        {record.isDiagnostic && <span className="badge text-bg-light fw-normal ms-1">diagnostic</span>}
                                    </span>
                                    <span className="text-muted small font-monospace">
                                        {new Date(record.at).toLocaleTimeString()} · {record.form.id.slice(0, 8)}
                                    </span>
                                </div>
                                <div className="small fw-semibold">
                                    {record.form.name}
                                    {record.by && <span className="fw-normal text-muted"> · {record.by.name}</span>}
                                    <span className="fw-normal text-muted"> · {describeRole(record.role)}</span>
                                </div>
                                {described && (
                                    <div className="small text-break">
                                        {described.title}
                                        {described.detail && ` · ${described.detail}`}
                                        {described.fields && described.fields.length > 0 && `: ${described.fields.join(", ")}`}
                                    </div>
                                )}
                                <details className="small">
                                    <summary className="text-muted">Raw record</summary>
                                    <FCode>{JSON.stringify(record, null, 2)}</FCode>
                                </details>
                            </FListGroupItem>
                        );
                    })}
                </FListGroup>
            </div>
        </div>
    );
}
