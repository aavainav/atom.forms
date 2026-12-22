import { AuditRecord, IAuditStore } from "@forms/report-editor";

/** What the page tells the page framing it as a report's audit history grows: `{ type: "audit", records }`, the records the report editor handed over, each once. */
export interface IAuditMessage {
    /** The records, in the order they were raised. */
    readonly records: ReadonlyArray<AuditRecord>;
    /** What the message is. */
    readonly type: "audit";
}

/** An audit store that keeps nothing itself: it hands each batch of records to the page framing this one, if that page is from this page's own origin. Unframed, the page is its own parent, and nothing here listens for them. */
export function createParentAuditStore(): IAuditStore {
    return {
        write: async records => {
            const message: IAuditMessage = { records, type: "audit" };
            window.parent.postMessage(message, window.location.origin);
        }
    };
}
