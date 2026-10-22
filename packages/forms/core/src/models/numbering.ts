import { IPagePosition } from "./page";

/** Asks the host for a number for a box it numbers, such as a charge's ticket number; rejects when none can be had. */
export type AssignNumber = (page: IPagePosition) => Promise<string>;

/** Tells the host a number it gave was released, with the page it was on; nothing waits on it. */
export type ReleaseNumber = (number: string, page: IPagePosition) => Promise<void>;
