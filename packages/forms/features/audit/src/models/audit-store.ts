import { AuditRecord } from "./audit-record";

/** Where the host keeps a report's audit history as it grows; the history it held comes back with the report. */
export interface IAuditStore {
    /** Takes the records raised since the last write, after each settled batch. Append-only: the host adds them to what it holds, matching by id, and is never handed a record twice once it has taken it. */
    write(records: ReadonlyArray<AuditRecord>): Promise<void>;
}
