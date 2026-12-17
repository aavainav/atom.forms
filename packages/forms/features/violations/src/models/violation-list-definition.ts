import { IViolation } from "./violation";

/** Describes a violation list: how it is identified, and how the violations in it are loaded. */
export interface IViolationListDefinition {
    /** Identifies the list, namespaced by owner (`sc-s438:violation`); registering over an id replaces it. */
    readonly id: string;

    /** Loads every violation in the list. */
    load: () => Promise<ReadonlyArray<IViolation>>;
}
