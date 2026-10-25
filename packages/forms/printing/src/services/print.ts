import { IResolvedFormCatalogItem } from "@forms/catalog";
import { IControllerManager, IFormIdentity, IPrintController, PageDefinition, PrintLayout } from "@forms/core";
import { createService, Singleton } from "@shrub/core";

import { IPrintProfile, PrintOrientation, PrintPaper } from "../models/print-profile";
import { IPrintingOptions } from "../options";

export const IPrintService = createService<IPrintService>("forms-print-service");
export const IPrintRegistrationService = createService<IPrintRegistrationService>("forms-print-registration-service");

/** The id of the copy offered for a form that has registered none of its own. */
export const allPagesProfileId = "all-pages";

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
    readonly profileId: string;
    /** The layout to print in, overriding the one the copy declares. */
    readonly layout?: PrintLayout;
}

/** Defines a service for printing a form as one of the copies it publishes. */
export interface IPrintService {
    /** Gets the copies that can be printed for the given form, falling back to a single copy of every page when the form registered none. */
    getProfiles(catalogItem: IResolvedFormCatalogItem): Array<IPrintProfile>;
    /** Puts the form into its print layout, opens the browser's print dialog, and restores the form afterwards. */
    print(controllers: IControllerManager, catalogItem: IResolvedFormCatalogItem, request: IPrintRequest): Promise<void>;
}

/** Defines a service for registering the copies a form can be printed as. */
export interface IPrintRegistrationService {
    /** Registers the copies printable for the identified form. Only one set may be registered per identity; a form registering none is offered a copy of every page instead. */
    registerProfiles(identity: IFormIdentity, profiles: ReadonlyArray<IPrintProfile>): void;
}

@Singleton
export class PrintService implements IPrintService, IPrintRegistrationService {
    private readonly _profiles: Map<string, ReadonlyArray<IPrintProfile>> = new Map<string, ReadonlyArray<IPrintProfile>>();

    constructor(
        @IPrintingOptions private readonly options: IPrintingOptions) {
    }

    getProfiles(catalogItem: IResolvedFormCatalogItem): Array<IPrintProfile> {
        const profiles = this._profiles.get(getProfileKey(catalogItem));

        if (profiles) {
            return [...profiles];
        }

        // a form with no copies of its own prints whole
        return [{
            id: allPagesProfileId,
            name: "All pages",
            description: "Every page of the form, one to a sheet.",
            layout: "top-down",
            pages: Array.from(this.getPageNames(catalogItem))
        }];
    }

    async print(controllers: IControllerManager, catalogItem: IResolvedFormCatalogItem, request: IPrintRequest): Promise<void> {
        const profile = this.getProfile(catalogItem, request.profileId);
        const layout = request.layout ?? profile.layout ?? "top-down";

        // a side-by-side copy with no orientation is turned landscape rather than shrunk
        const orientation = profile.orientation ?? this.options.orientation ?? (layout === "side-by-side" ? "landscape" : "portrait");
        const paper = profile.paper ?? this.options.paper ?? "letter";
        const margin = this.options.margin ?? defaultMargin;

        this.validateProfile(catalogItem, profile);

        const printController = controllers.getController<IPrintController>(IPrintController);
        const formController = controllers.getFormController();

        const originalForm = formController.form.mode === "viewable" ? undefined : formController.form;
        if (originalForm) {
            formController.setForm(originalForm.setMode("viewable"));
        }

        this.applyPageRules(orientation, paper, margin);
        printController.begin({ layout, pageNames: profile.pages, scale: profile.scale });

        try {
            await this.waitForLayout();

            if (profile.scale === undefined) {
                // the pages are laid out first, then scaled to fit in a second pass
                printController.begin({ layout, pageNames: profile.pages, scale: this.getScale(layout, orientation, paper, margin) });
                await this.waitForLayout();
            }

            window.print();
        }
        finally {
            // window.print() blocks until the dialog closes, so the sheets are done
            printController.end();
            this.removePageRules();

            if (originalForm) {
                formController.setForm(originalForm);
            }
        }
    }

    registerProfiles(identity: IFormIdentity, profiles: ReadonlyArray<IPrintProfile>): void {
        // a set registered without a version could never match a resolved item
        if (!identity.version) {
            throw new Error(`Print profiles must be registered with the version of the form they belong to, but those for ${identity.name} named none.`);
        }

        const key = getProfileKey(identity);

        if (this._profiles.has(key)) {
            throw new Error(`Print profiles for the form with the name of ${identity.name} and version ${identity.version} have already been registered.`);
        }

        const duplicate = profiles.find((profile, index) => profiles.findIndex(other => other.id === profile.id) !== index);

        if (duplicate) {
            throw new Error(`More than one print profile for ${identity.name} carries the id ${duplicate.id}.`);
        }

        this._profiles.set(key, profiles);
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

    /** Gets the names of the page types the given form carries, in the order the form declares them. */
    private getPageNames(catalogItem: IResolvedFormCatalogItem): Array<string> {
        return new catalogItem.ctor().getChildDefinitions().map((pageDefinition: PageDefinition) => pageDefinition.name);
    }

    /** Gets the copy with the given id, which the dialog offering it read from this same service. */
    private getProfile(catalogItem: IResolvedFormCatalogItem, profileId: string): IPrintProfile {
        const profile = this.getProfiles(catalogItem).find(candidate => candidate.id === profileId);

        if (!profile) {
            throw new Error(`No print profile with the id of ${profileId} is registered for ${catalogItem.name}.`);
        }

        return profile;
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
    private validateProfile(catalogItem: IResolvedFormCatalogItem, profile: IPrintProfile): void {
        const pageNames = this.getPageNames(catalogItem);
        const unknown = profile.pages.find(pageName => !pageNames.includes(pageName));

        if (unknown) {
            throw new Error(`The print profile ${profile.id} for ${catalogItem.name} names the page ${unknown}, which the form does not carry.`);
        }
    }

    /** Waits for the browser to lay out the pages the print controller has just asked for. */
    private waitForLayout(): Promise<void> {
        // measured on the second frame, once the scheduled render has painted
        return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    }
}

/** Keys a set of copies by the form it belongs to. Registration rejects an identity without a version, so both sides of the lookup name a concrete one. */
function getProfileKey({ name, version }: IFormIdentity): string {
    return `${name}@${version}`;
}
