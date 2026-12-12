/** What came with a record the host held, counted. */
export interface IArrivalCounts {
    /** How many audit records came with the record. */
    readonly auditRecords: number;
    /** How many review comments came with it. */
    readonly comments: number;
    /** How many workflow moves its history holds. */
    readonly transitions: number;
}

/** What every arrival carries. */
export interface IFormArrival {
    /** The id of the form it is about, so a form that arrives some other way is not taken for this one. */
    readonly formId: string;
}

/** A form read from a record the host held; the counts are what came with it. */
export interface ILoadedFormArrival extends IArrivalCounts, IFormArrival {
    /** Says the form was loaded. */
    readonly kind: "loaded";
}

/** A form begun without a record: `open` when there was nothing to load, `new` when the user started a new form, from `template` and as `variant` when they picked them. */
export interface IStartedFormArrival extends IFormArrival {
    /** Says the form was started. */
    readonly kind: "started";
    /** Why it was started: nothing to load, or the user asked for a new one. */
    readonly reason: "new" | "open";
    /** The host template it was started from, when the user picked one. */
    readonly template?: string;
    /** The blank form it was started as, when the form has more than one. */
    readonly variant?: string;
}

/** How a form came to be shown, as whoever loaded it said. */
export type FormArrival = ILoadedFormArrival | IStartedFormArrival;
