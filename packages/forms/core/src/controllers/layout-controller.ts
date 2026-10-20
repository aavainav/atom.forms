import { IController, Controller, ControllerKey } from "./controller";
import { RegisterController } from "./controller-registry";

import { FieldDefinition } from "../models/field-definition";
import { HiddenFieldModel } from "../models/hidden-field";
import { PageModel } from "../models/page";
import { PageDefinition } from "../models/page-definition";
import { IPageLink } from "../models/page-link";
import { SectionCollectionDefinition } from "../models/section-collection-definition";
import { SectionDefinition } from "../models/section-definition";

/** How a report's pages are laid out: as the paper form, or a section at a time. */
export type FormLayout = "paper" | "wizard";

/** Takes over a list's Add for the host, as a citation's violations panel does. */
export interface IWizardAddEntry {
    /** Adds an entry the host's way. */
    add(step: IWizardListStep): void;
    /** Why Add is closed for the list, or undefined while it's open. */
    getDisabledReason(step: IWizardListStep): string | undefined;
}

/** The entry being filled in from a list step, and the step of it showing. */
export interface IWizardInstancePosition {
    readonly pageId: string;
    readonly stepIndex: number;
}

/** One entry of a list step: a repeating page with any page paired with it, and the steps that fill them in. */
export interface IWizardInstance {
    /** The page the entry is removed by; a paired partner goes with it. */
    readonly pageId: string;
    readonly steps: ReadonlyArray<IWizardSectionStep>;
    /** Such as "Person 2 · Unit 2". */
    readonly title: string;
}

/** A step listing a repeating page's entries, to add, remove, or fill in one at a time. */
export interface IWizardListStep {
    readonly instances: ReadonlyArray<IWizardInstance>;
    readonly kind: "list";
    /** The page added and removed from the list: the one leading a pair. */
    readonly pageDefinition: PageDefinition;
    /** Such as "Person & Unit". */
    readonly title: string;
}

/** The last step: the report as a whole, to check before saving or issuing. */
export interface IWizardReviewStep {
    readonly kind: "review";
    readonly title: string;
}

/** A step showing one section of one page. */
export interface IWizardSectionStep {
    readonly kind: "section";
    readonly pageId: string;
    readonly section: SectionDefinition | SectionCollectionDefinition;
    readonly title: string;
}

export type WizardStep = IWizardListStep | IWizardReviewStep | IWizardSectionStep;

/** The kinds of wizard step: a list of a repeating page's entries, the review, or one section. */
export type WizardStepKind = WizardStep["kind"];

/** Defines a controller that holds how a report is laid out and, in the wizard layout, the step showing. */
export interface ILayoutController extends IController {
    /** What takes over a list's Add, set by the host; undefined adds a blank page. */
    readonly addEntry?: IWizardAddEntry;
    /** The entry being filled in from a list step; undefined while a list or a section step shows. */
    readonly instance?: IWizardInstancePosition;
    /** Whether the step showing was opened from the review step, which it offers to go back to in place of moving on. */
    readonly isFromReview: boolean;
    readonly layout: FormLayout;
    /** The row showing on a section collection's step, counting from zero; back to the first whenever the step changes. */
    readonly rowIndex: number;
    /** The step showing in the wizard layout, counting from zero. */
    readonly stepIndex: number;

    /** Goes back to the review step from one opened from it. */
    backToReview(): void;
    /** Goes back from an entry to its list. */
    closeInstance(): void;
    /** Opens an entry of the list step showing, at one of its steps. */
    editInstance(pageId: string, stepIndex?: number): void;
    /** The wizard's steps, following the tabs: a page's sections in turn, and a repeating page, with its partner, as one list. */
    getSteps(): Array<WizardStep>;
    /** Shows a row of the section collection on the step showing. */
    goToRow(index: number): void;
    /** Shows the step at the position, held to the steps there are, and closes any entry. */
    goToStep(index: number): void;
    /** Opens a step, or a step of an entry of a list step, from the review step, remembering to come back. */
    openFromReview(stepIndex: number, instance?: IWizardInstancePosition): void;
    /** Sets what takes over a list's Add, or clears it. */
    setAddEntry(addEntry: IWizardAddEntry | undefined): void;
    /** Lays the report out as given. */
    setLayout(layout: FormLayout): void;
}

/** Holds a report's layout, and the wizard's step. */
@RegisterController(ControllerKey.layout)
export class LayoutController extends Controller implements ILayoutController {
    private _addEntry?: IWizardAddEntry;
    private _instance?: IWizardInstancePosition;
    private _isFromReview = false;
    private _layout: FormLayout = "paper";
    private _rowIndex = 0;
    private _stepIndex = 0;

    get addEntry(): IWizardAddEntry | undefined {
        return this._addEntry;
    }

    get instance(): IWizardInstancePosition | undefined {
        return this._instance;
    }

    get isFromReview(): boolean {
        return this._isFromReview;
    }

    get layout(): FormLayout {
        return this._layout;
    }

    get rowIndex(): number {
        return this._rowIndex;
    }

    get stepIndex(): number {
        return this._stepIndex;
    }

    backToReview(): void {
        this.goToStep(this.getSteps().length - 1);
    }

    closeInstance(): void {
        if (this._instance) {
            this._instance = undefined;
            this._rowIndex = 0;
            this.emitChanged();
        }
    }

    editInstance(pageId: string, stepIndex = 0): void {
        this._instance = { pageId, stepIndex };
        this._rowIndex = 0;
        this.emitChanged();
    }

    getSteps(): Array<WizardStep> {
        const form = this.manager.getFormController().form;
        const pages = form.getPages();
        const listed = new Set<PageDefinition>();
        const steps: Array<WizardStep> = [];

        for (const pageId of this.manager.getNavigationController().pageIds) {
            const definition = pages.find(page => page.id === pageId)?.getDefinition<PageDefinition>();

            if (!definition || listed.has(definition)) {
                continue;
            }

            if (!definition.isRepeating) {
                steps.push(...this.getSectionSteps(pageId, definition));
                continue;
            }

            // the first of a pair met in the tabs leads it; both are listed together
            const link = this.findPairedLink(definition);
            const partner = link && [link.from, link.to].map(end => end.getPageDefinition()).find(end => end !== definition);

            listed.add(definition);
            if (partner) {
                listed.add(partner);
            }

            steps.push(...this.getRepeatingSteps(definition, partner, link));
        }

        // the report as a whole comes last, once there is anything to check
        if (steps.length) {
            steps.push({ kind: "review", title: "Review" });
        }

        return steps;
    }

    goToRow(index: number): void {
        if (index !== this._rowIndex) {
            this._rowIndex = index;
            this.emitChanged();
        }
    }

    goToStep(index: number): void {
        const next = Math.max(0, Math.min(index, this.getSteps().length - 1));

        if (next !== this._stepIndex || this._instance || this._isFromReview) {
            this._stepIndex = next;
            this._instance = undefined;
            this._isFromReview = false;
            this._rowIndex = 0;
            this.emitChanged();
        }
    }

    openFromReview(stepIndex: number, instance?: IWizardInstancePosition): void {
        this._stepIndex = stepIndex;
        this._instance = instance;
        this._isFromReview = true;
        this._rowIndex = 0;
        this.emitChanged();
    }

    setAddEntry(addEntry: IWizardAddEntry | undefined): void {
        if (addEntry !== this._addEntry) {
            this._addEntry = addEntry;
            this.emitChanged();
        }
    }

    setLayout(layout: FormLayout): void {
        if (layout !== this._layout) {
            this._layout = layout;
            this.emitChanged();
        }
    }

    public dispose(): void {
        this._addEntry = undefined;
        this._instance = undefined;
        this._isFromReview = false;
        this._layout = "paper";
        this._rowIndex = 0;
        this._stepIndex = 0;
    }

    /** The paired link the definition is an end of, if any. */
    private findPairedLink(definition: PageDefinition): IPageLink | undefined {
        return this.manager.getFormController().form.pageLinks.find(link => link.isPaired && [link.from.getPageDefinition(), link.to.getPageDefinition()].includes(definition));
    }

    /** The list of a repeating page's entries: named by the one section that differs between pages, when there is one
     * ("Violation 2"), or by the pages' titles ("Person 2 · Unit 2"). */
    private getListStep(definition: PageDefinition, ends: Array<PageDefinition>, differing: Array<SectionDefinition | SectionCollectionDefinition>, link?: IPageLink): IWizardListStep {
        const form = this.manager.getFormController().form;
        const single = differing.length === 1 ? differing[0] : undefined;

        const instances = form.getPagesFor(definition).map((page, index): IWizardInstance => {
            const members = [page, ...(link ? form.getLinkedPages(link, page) : [])];
            const numbered = (member: PageModel) => `${member.getDefinition<PageDefinition>().title} ${form.getPagesFor(member.getDefinition()).indexOf(member) + 1}`;

            return {
                pageId: page.id!,
                steps: members.flatMap(member => this.getSectionSteps(member.id!, member.getDefinition()).filter(step => differing.includes(step.section))),
                title: single ? `${single.title} ${index + 1}` : members.map(numbered).join(" · ")
            };
        });

        return { instances, kind: "list", pageDefinition: definition, title: single ? single.title : ends.map(end => end.title).join(" & ") };
    }

    /** A repeating page's steps, with any partner's: a shared section once, on the first page, since every page holds the
     * same; the sections that differ by page as one list, where the first of them sits, each entry walking only those. */
    private getRepeatingSteps(definition: PageDefinition, partner: PageDefinition | undefined, link: IPageLink | undefined): Array<WizardStep> {
        const form = this.manager.getFormController().form;
        const ends = partner ? [definition, partner] : [definition];
        const differing = ends.flatMap(end => this.getSections(end).filter(section => !section.isShared));
        const steps: Array<WizardStep> = [];

        for (const end of ends) {
            for (const section of this.getSections(end)) {
                if (section.isShared) {
                    steps.push({ kind: "section", pageId: form.getPagesFor(end)[0].id!, section, title: section.title });
                } else if (!steps.some(step => step.kind === "list")) {
                    steps.push(this.getListStep(definition, ends, differing, link));
                }
            }
        }

        return steps;
    }

    /** A page's sections with a field to fill. */
    private getSections(definition: PageDefinition): Array<SectionDefinition | SectionCollectionDefinition> {
        return (definition.children as Array<SectionDefinition | SectionCollectionDefinition>).filter(section => this.hasFieldToFill(section));
    }

    /** A page's sections with a field to fill, a step each. */
    private getSectionSteps(pageId: string, definition: PageDefinition): Array<IWizardSectionStep> {
        return this.getSections(definition).map(section => ({ kind: "section", pageId, section, title: section.title }));
    }

    /** Whether a section has a field the officer fills, rather than only hidden ones, such as a person's link to a unit. */
    private hasFieldToFill(section: SectionDefinition | SectionCollectionDefinition): boolean {
        return section.children.some(child => child instanceof FieldDefinition && child.valueType !== HiddenFieldModel);
    }
}
