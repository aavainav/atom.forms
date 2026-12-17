import React from "react";
import { FCode, FListGroup, FListGroupItem, IReportData } from "@forms/core";
import { IReportBundle, IReviewComment, ReviewTarget } from "@forms/report-editor";

import { IHeldReport } from "./migration-demo-data";

interface IMigrationPanelProps {
    /** The report as the host holds it now: as first saved, or as the officer last saved it. */
    readonly saved: IHeldReport;
    /** What the report editor holds, read once it has opened the report; undefined until then. */
    readonly opened: IReportBundle | undefined;
}

/** Where a comment is, in the names it was made with. */
function describeTarget(target: ReviewTarget): string {
    switch (target.level) {
        case "field":
            return `${target.section} › ${target.field}`;
        case "section":
            return target.section;
        case "page":
            return target.page;
        default:
            return "the report";
    }
}

/** A field's key in the data contract, from its definition's name: vehicle-plate-state is vehiclePlateState. */
function toKey(field: string): string {
    return field.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

/** Whether the data holds the key anywhere, as an edition's extract writes every field it has. */
function holdsKey(value: unknown, key: string): boolean {
    if (Array.isArray(value)) {
        return value.some(item => holdsKey(item, key));
    }

    return typeof value === "object" && value !== null && Object.entries(value).some(([name, inner]) => name === key || holdsKey(inner, key));
}

/** What became of a comment between the saved record and the opened report. */
function describeFate(saved: IReviewComment, opened: IReviewComment | undefined, data: IReportData): string {
    if (!opened) {
        return "not loaded";
    }

    if (opened.target.level === "field" && !holdsKey(data, toKey(opened.target.field))) {
        return "orphaned: this edition has no such field, so review names it where it was made";
    }

    return JSON.stringify(saved.target) === JSON.stringify(opened.target) ? "kept on its field" : `moved to ${describeTarget(opened.target)}`;
}

/** Shows the report as the host holds it beside what the report editor opened: the edition, the units, and where each comment went. */
export default function MigrationPanel({ saved, opened }: IMigrationPanelProps): React.JSX.Element {
    const isMigrated = !!opened && opened.data.version !== saved.data.version;

    return (
        <div className="d-flex flex-column" style={{ gap: "1rem" }}>
            <div>
                <h6 className="mb-1">Saved on <span className="badge text-bg-secondary">{saved.data.version}</span> <span className="badge text-bg-light">{saved.status}</span></h6>
                <p className="text-muted small mb-1">The record as the host holds it. A save writes it again, on the edition it is open on.</p>
                <FCode>{JSON.stringify(saved.data.units, null, 2)}</FCode>
            </div>
            <div>
                <h6 className="mb-1">
                    Opened as {opened ? <span className="badge text-bg-secondary">{opened.data.version}</span> : <span className="text-muted small">loading…</span>}
                    {opened && <span className={`badge ms-1 text-bg-${isMigrated ? "warning" : "light"}`}>{isMigrated ? "migrated" : "as saved"}</span>}
                </h6>
                {opened && (
                    <>
                        <FCode>{JSON.stringify(opened.data.units, null, 2)}</FCode>
                        <FListGroup>
                            {saved.comments.map(comment => (
                                <FListGroupItem key={comment.id}>
                                    <div className="small fw-semibold">{describeTarget(comment.target)}</div>
                                    <div className="small">{comment.text}</div>
                                    <div className="small text-muted">{describeFate(comment, opened.comments.find(each => each.id === comment.id), opened.data)}</div>
                                </FListGroupItem>
                            ))}
                        </FListGroup>
                    </>
                )}
            </div>
        </div>
    );
}
