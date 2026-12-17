import { IControllerManager, IPrintController, IPrintCopy, IPrintState, FormModel, PersonalInformationKind, PrintLayout, PrintOrientation, PrintPaper } from "@forms/core";
import { createService, Singleton } from "@shrub/core";

import { IPrintingOptions } from "../options";

export const IPrintService = createService<IPrintService>("forms-print-service");

/** The id of the copy offered for a form that declares none of its own. */
export const allPagesCopyId = "all-pages";

/** The id of the copy offered for every form whose boxes hold personal information, with all of it blacked out. */
export const publicCopyId = "public";

/** The element the `@page` rules for the print in progress are written into. */
const pageRulesElementId = "f-print-page-rules";

/** The class the page collection renders its printable pages under. */
const printElementSelector = ".f-print";

/** The margin left around the sheet, in inches, when neither the copy nor the module options name one. */
const defaultMargin = 0.4;

/** The gap between two pages printed beside one another, in CSS pixels, matching the 0.25in the stylesheet sets. */
const pageGap = 24;

/** The number of CSS pixels an inch maps to when printing. */
const pixelsPerInch = 96;

/** The share of the sheet a copy is fitted into, leaving a little of it spare. */
const fitSafetyFactor = 0.95;

/** The printable sheet sizes, as [width, height] in CSS pixels at the 96dpi a browser maps print units by. */
const paperSizes: Record<PrintPaper, [number, number]> = {
    a4: [794, 1123],
    legal: [816, 1344],
    letter: [816, 1056]
};

/** Identifies what to print: which copy of the form, and the layout to print it in when the user chose one other than the copy's own. */
export interface IPrintRequest {
    /** The id of the copy to print. */
    readonly copyId: string;
    /** The layout to print in, overriding the one the copy declares. */
    readonly layout?: PrintLayout;
}

/** Defines a service for printing a form as one of the copies it declares. */
export interface IPrintService {
    /** Gets the copies the given form prints as: its own, or one copy of every page when it declares none, then a public copy when any of its boxes holds personal information. */
    getCopies(form: FormModel<object>): ReadonlyArray<IPrintCopy>;
    /** Puts the form into its print layout, opens the browser's print dialog, and restores the form afterwards. */
    print(controllers: IControllerManager, request: IPrintRequest): Promise<void>;
}

@Singleton
export class PrintService implements IPrintService {
    constructor(
        @IPrintingOptions private readonly options: IPrintingOptions) {
    }

    getCopies(form: FormModel<object>): ReadonlyArray<IPrintCopy> {
        // a form with no copies of its own prints whole
        const copies: ReadonlyArray<IPrintCopy> = form.printCopies.length ? form.printCopies : [{
            id: allPagesCopyId,
            name: "All pages",
            description: "Every page of the form, one to a sheet.",
            layout: "top-down",
            pages: this.getPageNames(form)
        }];
        const kinds = form.getPersonalInformationKinds();

        // only where a box is tagged, or it would black out nothing while saying it had
        return kinds.length ? [...copies, this.getPublicCopy(form, kinds)] : copies;
    }

    async print(controllers: IControllerManager, request: IPrintRequest): Promise<void> {
        const formController = controllers.getFormController();
        const copy = this.getCopy(formController.form, request.copyId);
        const layout = request.layout ?? copy.layout ?? "top-down";

        // a side-by-side copy with no orientation is turned landscape rather than shrunk
        const orientation = copy.orientation ?? this.options.orientation ?? (layout === "side-by-side" ? "landscape" : "portrait");
        const paper = copy.paper ?? this.options.paper ?? "letter";
        const margin = this.options.margin ?? defaultMargin;

        this.validateCopy(formController.form, copy);

        const printController = controllers.getController<IPrintController>(IPrintController);
        const redacts = copy.redacts ?? [];

        // read as a finished record, and blacked out where the copy says; a form already so is left alone
        const originalForm = formController.form;
        const viewableForm = originalForm.setMode("viewable");
        const printedForm = redacts.length ? viewableForm.redact(redacts) : viewableForm;

        if (printedForm !== originalForm) {
            formController.setForm(printedForm);
        }

        this.applyPageRules(orientation, paper, margin);

        // one time for the whole print, which the second pass carries over
        const state: IPrintState = { copyId: copy.id, copyName: copy.name, layout, pageNames: copy.pages, printedAt: new Date(), redacts, scale: copy.scale };
        printController.begin(state);

        try {
            await this.waitForLayout();

            if (copy.scale === undefined) {
                // the pages are laid out first, then scaled to fit in a second pass
                printController.begin({ ...state, scale: this.getScale(layout, orientation, paper, margin) });
                await this.waitForLayout();
            }

            window.print();
        }
        finally {
            // window.print() blocks until the dialog closes, so the sheets are done
            printController.end();
            this.removePageRules();

            // the very form from before, which lifts the bars along with the mode
            if (printedForm !== originalForm) {
                formController.setForm(originalForm);
            }
        }
    }

    /** Writes the `@page` rules the print in progress needs, which cannot be selected by a class and so are swapped at print time. */
    private applyPageRules(orientation: PrintOrientation, paper: PrintPaper, margin: number): void {
        let element = document.getElementById(pageRulesElementId);

        if (!element) {
            element = document.createElement("style");
            element.id = pageRulesElementId;
            document.head.append(element);
        }

        element.textContent = `@page { size: ${paper} ${orientation}; margin: ${margin}in; }`;
    }

    /** Gets the copy with the given id, which the dialog offering it read from this same service. */
    private getCopy(form: FormModel<object>, copyId: string): IPrintCopy {
        const matches = this.getCopies(form).filter(candidate => candidate.id === copyId);

        if (!matches.length) {
            throw new Error(`${form.name} has no copy with the id of ${copyId}.`);
        }

        // two copies under one id would leave the second unreachable
        if (matches.length > 1) {
            throw new Error(`${form.name} has more than one copy with the id of ${copyId}.`);
        }

        return matches[0];
    }

    /** Gets the names of the page types the given form carries, in the order the form declares them. */
    private getPageNames(form: FormModel<object>): Array<string> {
        return form.getChildDefinitions().map(pageDefinition => pageDefinition.name);
    }

    /** Every page, with every box holding personal information blacked out. */
    private getPublicCopy(form: FormModel<object>, kinds: ReadonlyArray<PersonalInformationKind>): IPrintCopy {
        return {
            id: publicCopyId,
            name: "Public copy",
            description: "Every page, with every box holding personal information blacked out.",
            layout: "top-down",
            pages: this.getPageNames(form),
            redacts: kinds
        };
    }

    /** Measures the pages laid out for print and gets the factor that fits them onto one sheet. */
    private getScale(layout: PrintLayout, orientation: PrintOrientation, paper: PrintPaper, margin: number): number | undefined {
        const element = document.querySelector(printElementSelector);
        const pages = element ? Array.from(element.children).filter((child): child is HTMLElement => child instanceof HTMLElement) : [];

        if (!pages.length) {
            return undefined;
        }

        const [sheetWidth, sheetHeight] = paperSizes[paper];
        const inset = margin * pixelsPerInch * 2;
        const printableWidth = (orientation === "landscape" ? sheetHeight : sheetWidth) - inset;
        const printableHeight = (orientation === "landscape" ? sheetWidth : sheetHeight) - inset;

        // top-down fits the widest page; side-by-side fits the whole row with gaps
        const contentWidth = layout === "side-by-side"
            ? pages.reduce((total, page) => total + page.offsetWidth, 0) + pageGap * (pages.length - 1)
            : Math.max(...pages.map(page => page.offsetWidth));

        const widthScale = printableWidth / contentWidth;

        // height binds only side-by-side; a long top-down page just continues onto the next sheet
        const heightScale = layout === "side-by-side"
            ? printableHeight / Math.max(...pages.map(page => page.offsetHeight))
            : 1;

        // only ever shrunk, never enlarged; the safety factor applies before the cap
        return Math.min(widthScale * fitSafetyFactor, heightScale * fitSafetyFactor, 1);
    }

    /** Removes the `@page` rules written for the print that has finished, so they cannot affect the next one. */
    private removePageRules(): void {
        document.getElementById(pageRulesElementId)?.remove();
    }

    /** Fails the print rather than printing a blank sheet when a copy names a page the form does not carry. */
    private validateCopy(form: FormModel<object>, copy: IPrintCopy): void {
        const pageNames = this.getPageNames(form);
        const unknown = copy.pages.find(pageName => !pageNames.includes(pageName));

        if (unknown) {
            throw new Error(`The copy ${copy.id} of ${form.name} names the page ${unknown}, which the form does not carry.`);
        }
    }

    /** Waits for the browser to lay out the pages the print controller has just asked for. */
    private waitForLayout(): Promise<void> {
        // measured on the second frame, once the scheduled render has painted
        return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    }
}
