/** Which page a number is for: its definition's name and where it sits among the pages of that definition. */
export interface IPagePosition {
    /** The name of the page's definition, such as "front-page". */
    readonly page: string;
    /** Where the page sits among its definition's pages, counting from zero. */
    readonly pageOrdinal: number;
}

/** Asks the host for a number for a box it numbers, such as a charge's ticket number; rejects when none can be had. */
export type AssignNumber = (page: IPagePosition) => Promise<string>;

/** Tells the host a number it gave was released, with the page it was on; nothing waits on it. */
export type ReleaseNumber = (number: string, page: IPagePosition) => Promise<void>;
