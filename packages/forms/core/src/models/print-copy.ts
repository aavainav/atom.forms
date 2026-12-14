import { PersonalInformationKind } from "./field-definition";

/** The arrangement the pages being printed are laid out in: beside one another on a sheet, or one beneath the next. */
export type PrintLayout = "side-by-side" | "top-down";

/** The way round a sheet is printed. */
export type PrintOrientation = "landscape" | "portrait";

/** The size of sheet a copy is printed on. */
export type PrintPaper = "a4" | "legal" | "letter";

/** Defines one printable copy of a form, e.g. the copy handed to the violator or the copy filed with the court. */
export interface IPrintCopy {
    /** Identifies the copy within the form it belongs to. */
    readonly id: string;
    /** The name shown when choosing what to print, e.g. "Violator copy". */
    readonly name: string;
    /** What the copy is for and who receives it, shown beneath its name. */
    readonly description?: string;
    /** The layout the copy prints in unless the user picks another. Defaults to "top-down". */
    readonly layout?: PrintLayout;
    /** The way round the sheet is printed. Defaults to landscape for a side-by-side copy and portrait otherwise. */
    readonly orientation?: PrintOrientation;
    /** The page definition names in this copy, in print order; a repeating page type contributes every instance. */
    readonly pages: ReadonlyArray<string>;
    /** The size of sheet the copy is printed on. Defaults to letter. */
    readonly paper?: PrintPaper;
    /** The kinds of personal information blacked out on this copy, such as a public copy's; none by default. */
    readonly redacts?: ReadonlyArray<PersonalInformationKind>;
    /** Pins the factor the pages are scaled by; the copy is measured and scaled to fit its sheet when omitted. */
    readonly scale?: number;
}
