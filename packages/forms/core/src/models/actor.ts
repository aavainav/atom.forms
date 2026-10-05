/** Who did something to a report, copied onto what they did so later changes do not rewrite it. */
export interface IActor {
    /** The agency the user serves, as the host names it: its name, or its identifier. */
    readonly agency?: string;
    /** The user's badge or employee number. */
    readonly badgeId?: string;
    /** The host's identifier for the user, which stays the same when their name changes. */
    readonly id: string;
    /** What the user is called, for showing beside what they did. */
    readonly name: string;
    /** The user's rank or title when they acted, such as "Sergeant". */
    readonly rank?: string;
}
