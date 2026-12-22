import { FormStatus } from "@forms/core";
import { createService, Singleton } from "@shrub/core";

import { AuditDescriber, AuditRecord, AuditRecordDetailKind, AuditRecordOf, AuditTone, IAuditRecordDescription } from "../models";

export const IAuditDescriptionService = createService<IAuditDescriptionService>("forms-audit-description-service");

/** A describer for each of the kinds given, kept against its kind. */
type AuditDescribers<K extends AuditRecordDetailKind> = { [P in K]?: AuditDescriber<P> };

/** Defines a service that puts audit records into words, each kind by the describer registered for it. */
export interface IAuditDescriptionService {
    /** Describes a record, or undefined when a person is not shown it. A kind nobody describes is named in words, as activity. */
    describe(record: AuditRecord): IAuditRecordDescription | undefined;
    /** Registers how a kind is described: the audit's own and core's are here already, a package registers the kinds it adds. Registering a kind twice throws. */
    register<K extends AuditRecordDetailKind>(kind: K, describe: AuditDescriber<K>): void;
}

@Singleton
export class AuditDescriptionService implements IAuditDescriptionService {
    private readonly describers: AuditDescribers<AuditRecordDetailKind> = {};

    constructor() {
        // what changed the report
        this.register("fields-edited", ({ fields }) => ({ category: "changes", title: `Edited ${this.count(fields.length, "field")}`, fields }));
        this.register("dropped", ({ fields, type }) => ({ category: "changes", title: `Filled from a dropped ${type}`, fields }));
        this.register("external-edited", ({ fields, vendor }) => ({ category: "changes", title: `Edited in ${vendor}`, fields }));
        this.register("page-added", ({ fields, page, pageOrdinal }) => ({ category: "changes", title: "Added a page", detail: this.describePage(page, pageOrdinal), fields }));
        this.register("page-removed", ({ fields, page, pageOrdinal }) => ({ category: "changes", title: "Removed a page", detail: this.describePage(page, pageOrdinal), fields }));
        this.register("number-released", ({ number, page, pageOrdinal }) => ({ category: "changes", title: `Released number ${number}`, detail: this.describePage(page, pageOrdinal) }));
        this.register("report-migrated", ({ from, to }) => ({ category: "changes", title: "Brought forward", detail: `Rev. ${from} → Rev. ${to}` }));

        // where the report stands
        this.register("form-started", ({ template }) => ({ category: "workflow", title: "Started the report", detail: template && `From the ${template} template` }));
        this.register("saved", () => ({ category: "workflow", title: "Saved" }));
        this.register("save-failed", () => ({ category: "workflow", title: "Save failed", tone: "negative" }));
        this.register("status-changed", ({ from, to }) => ({ category: "workflow", title: "Status changed", detail: this.describeMove(from, to), tone: this.toneOf(to) }));
        this.register("workflow-transition", ({ from, note, title, to, transition }) => ({ category: "workflow", title: title ?? this.capitalize(this.toWords(transition)), detail: this.describeMove(from, to), note, tone: this.toneOf(to) }));

        this.register("validated", ({ fields, issueCount }) => ({ category: "checks", title: issueCount ? `Checked: ${this.count(issueCount, "issue")}` : "Checked: no issues", fields }));

        // who looked at it, and what else was done around it
        this.register("form-opened", () => ({ category: "activity", title: "Opened" }));
        this.register("form-loaded", () => ({ category: "activity", title: "Opened" }));
        this.register("form-restored", () => ({ category: "activity", title: "Returned to" }));
        this.register("form-closed", ({ isDirty }) => ({ category: "activity", title: isDirty ? "Closed with unsaved changes" : "Closed" }));
        this.register("print-started", ({ copyName, redacts }) => ({ category: "activity", title: "Printed", detail: redacts.length ? `${copyName}, redacted: ${redacts.join(", ")}` : copyName }));
        this.register("report-created", ({ reportForm }) => ({ category: "activity", title: `Created a ${reportForm.name}` }));
        this.register("report-data-viewed", ({ tab }) => ({ category: "activity", title: "Viewed the report data", detail: tab }));
        this.register("report-data-copied", ({ tab }) => ({ category: "activity", title: "Copied the report data", detail: tab }));
        this.register("preset-saved", ({ fields, preset }) => ({ category: "activity", title: `Saved preset ${preset}`, fields }));
        this.register("preset-deleted", ({ preset }) => ({ category: "activity", title: `Deleted preset ${preset}` }));
        this.register("preset-skipped", ({ field, preset, reason }) => ({ category: "activity", title: `Preset ${preset} left a field alone`, detail: `${field}, ${reason}` }));
        this.register("session-discarded", ({ reason }) => ({ category: "activity", title: "Discarded kept work", detail: reason }));

        // kept for troubleshooting, which the History panel leaves out
        this.register("layout-changed", ({ to }) => ({ category: "activity", title: to === "wizard" ? "Switched to the wizard" : "Switched to the paper form" }));
        this.register("page-focused", ({ page, pageOrdinal }) => ({ category: "activity", title: "Turned to a page", detail: this.describePage(page, pageOrdinal) }));
        this.register("print-ended", () => ({ category: "activity", title: "Left the print" }));
        this.register("setting-skipped", ({ key, reason }) => ({ category: "activity", title: "Skipped a form setting", detail: `${key}, ${reason}` }));
        this.register("step-focused", ({ entry, entryStep, step }) => ({ category: "activity", title: "Went to a step", detail: entry ? `${step}: ${entry}, ${entryStep ?? ""}` : step }));
    }

    describe(record: AuditRecord): IAuditRecordDescription | undefined {
        return this.describers[record.kind]
            ? this.describeAs(record.kind, record)
            : { category: "activity", title: this.capitalize(this.toWords(record.kind)) };
    }

    register<K extends AuditRecordDetailKind>(kind: K, describe: AuditDescriber<K>): void {
        if (this.describers[kind]) {
            throw new Error(`"${kind}" is already described.`);
        }

        // written through the map as K sees it, so each kind keeps its own describer
        const describers: AuditDescribers<K> = this.describers;
        describers[kind] = describe;
    }

    private capitalize(text: string): string {
        return text.charAt(0).toUpperCase() + text.slice(1);
    }

    private count(count: number, noun: string): string {
        return `${count} ${noun}${count === 1 ? "" : "s"}`;
    }

    /** Describes a record by the describer for its kind. */
    private describeAs<K extends AuditRecordDetailKind>(kind: K, record: AuditRecordOf<K>): IAuditRecordDescription | undefined {
        return this.describers[kind]?.(record);
    }

    private describeMove(from: string, to: string): string {
        return `${this.capitalize(this.toWords(from))} → ${this.capitalize(this.toWords(to))}`;
    }

    private describePage(page: string, pageOrdinal: number): string {
        return `${this.capitalize(this.toWords(page))} ${pageOrdinal + 1}`;
    }

    /** How a move to the status reads: accepted is positive, turned back or ended is negative, anything between is neither. */
    private toneOf(status: FormStatus): AuditTone | undefined {
        switch (status) {
            case "approved":
            case "issued":
                return "positive";
            case "canceled":
            case "rejected":
            case "voided":
                return "negative";
            default:
                return undefined;
        }
    }

    /** "inReview" and "session-restored" both read as words. */
    private toWords(text: string): string {
        return text.replace(/([A-Z])/g, " $1").replace(/-/g, " ").toLowerCase();
    }
}
