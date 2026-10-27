import { createController, IController, Controller } from "./controller";
import { RegisterController } from "./controller-registry";
import { IFormController } from "./form-controller";
import { INavigationController, INavigationTarget } from "./navigation-controller";

import { FieldModel, TValueType } from "../models/field";
import { FieldDefinition } from "../models/field-definition";
import { HiddenFieldModel } from "../models/hidden-field";
import { PageModel } from "../models/page";
import { PageDefinition } from "../models/page-definition";
import { IPageLink } from "../models/page-link";
import { SectionModel } from "../models/section";
import { SectionCollection } from "../models/section-collection";
import { SectionCollectionDefinition } from "../models/section-collection-definition";
import { SectionDefinition } from "../models/section-definition";
import { isExternalContent, isOptionValue } from "../utils/field-values";

/** How a report's pages are laid out: as the paper form, or a section at a time. */
export type FormLayout = "paper" | "wizard";

/** Takes over a list's Add for the host, as a citation's violations panel does. */
export interface IWizardAddEntry {
    /** Adds an entry the host's way. */
    add(step: IWizardListStep): void;
    /** Why Add is closed for the list, or undefined while it's open. */
    getDisabledReason(step: IWizardListStep): string | undefined;
}

/** One filled box on a step: what it is called and what it holds. */
export interface IWizardAnswer {
    /** The box's label, with its row in front for a collection ("Passenger 2 · First Name"). */
    readonly label: string;
    /** What it holds, as the officer reads it: an option's description, Yes for a tick, "Drawing" for a picture. */
    readonly value: string;
}

/** Where something on the form is shown in the wizard: a step, the step of an entry within it, and the row of a collection. */
export interface IWizardLocation {
    /** The entry, and its step, when the place is inside a list step; undefined for a section step. */
    readonly instance?: IWizardInstancePosition;
    /** The row of a section collection, counting from zero; 0 for an ordinary section. */
    readonly rowIndex: number;
    /** The step, counting from zero. */
    readonly stepIndex: number;
}

/** The entry being filled in from a list step, and the step of it showing. */
export interface IWizardInstancePosition {
    /** The page the entry is known by, its lead page. */
    readonly pageId: string;
    /** The step of the entry showing, counting from zero. */
    readonly stepIndex: number;
}

/** One entry of a list step: a repeating page with any page paired with it, and the steps that fill them in. */
export interface IWizardInstance {
    /** The page the entry is removed by; a paired partner goes with it. */
    readonly pageId: string;
    /** The steps that fill the entry in, its pages' sections that differ between entries. */
    readonly steps: ReadonlyArray<IWizardSectionStep>;
    /** A few words on what the entry holds, from its page, which heads it in its list; none when the page says nothing. */
    readonly summary?: string;
    /** What the entry is called, such as "Violation 2" or "Person 2 · Unit 2". */
    readonly title: string;
}

/** A step listing a repeating page's entries, to add, remove, or fill in one at a time. */
export interface IWizardListStep {
    /** The entries, one for each page of the repeating page, with any page paired with it. */
    readonly instances: ReadonlyArray<IWizardInstance>;
    /** Marks a list step. */
    readonly kind: "list";
    /** The page added and removed from the list: the one leading a pair. */
    readonly pageDefinition: PageDefinition;
    /** What the list is called, such as "Violation" or "Person & Unit". */
    readonly title: string;
}

/** The last step: the report as a whole, to check before saving or issuing. */
export interface IWizardReviewStep {
    /** Marks the review step. */
    readonly kind: "review";
    /** What the step is called: "Review". */
    readonly title: string;
}

/** A step showing one section of one page. */
export interface IWizardSectionStep {
    /** Marks a section step. */
    readonly kind: "section";
    /** The page the section is drawn on. */
    readonly pageId: string;
    /** The section, or section collection, the step shows. */
    readonly section: SectionDefinition | SectionCollectionDefinition;
    /** What the step is called: the section's title. */
    readonly title: string;
}

/** Which wizard step is showing, by name: the step, and for a list's entry, which entry and which of its steps. */
export interface IWizardStepFocus {
    /** The entry being filled in, such as "Violation 2"; undefined outside a list's entry. */
    readonly entry?: string;
    /** The entry's step showing, such as "Charge"; undefined outside a list's entry. */
    readonly entryStep?: string;
    /** The step showing, such as "Vehicle", "Violation" or "Review". */
    readonly step: string;
}

export type WizardStep = IWizardListStep | IWizardReviewStep | IWizardSectionStep;

/** The kinds of wizard step: a list of a repeating page's entries, the review, or one section. */
export type WizardStepKind = WizardStep["kind"];

/** Defines a controller that holds how a report is laid out and, in the wizard layout, the step showing. */
export interface ILayoutController extends IController {
    /** What takes over a list's Add, set by the host; undefined adds a blank page. */
    readonly addEntry?: IWizardAddEntry;
    /** The box to put the officer in once its step is drawn, which the wizard focuses and clears. */
    readonly focusFieldId?: string;
    /** The entry being filled in from a list step; undefined while a list or a section step shows. */
    readonly instance?: IWizardInstancePosition;
    /** Whether the step showing was opened from the review step, which it offers to go back to in place of moving on. */
    readonly isFromReview: boolean;
    /** The form layout type. */
    readonly layout: FormLayout;
    /** The review cards the officer opened or closed, by key; a card left alone is open only while it has an issue. */
    readonly reviewCards: ReadonlyMap<string, boolean>;
    /** The row showing on a section collection's step, counting from zero; back to the first whenever the step changes. */
    readonly rowIndex: number;
    /** The step showing in the wizard layout, counting from zero. */
    readonly stepIndex: number;

    /** Goes back to the review step from one opened from it. */
    backToReview(): void;
    /** Clears the box to focus, once the wizard has put the officer in it. */
    clearFocus(): void;
    /** Goes back from an entry to its list. */
    closeInstance(): void;
    /** Opens an entry of the list step showing, at one of its steps. */
    editInstance(pageId: string, stepIndex?: number): void;
    /** The filled boxes of section steps, in order, as the review and a list entry show them; hidden and empty ones left out. */
    getAnswers(steps: ReadonlyArray<IWizardSectionStep>): Array<IWizardAnswer>;
    /** The wizard's steps, following the tabs: a page's sections in turn, and a repeating page, with its partner, as one list. */
    getSteps(): Array<WizardStep>;
    /** Shows a row of the section collection on the step showing. */
    goToRow(index: number): void;
    /** Shows the step at the position, held to the steps there are, and closes any entry. */
    goToStep(index: number): void;
    /** Where a page, or a box on it, is shown in the wizard; undefined for one no step shows. */
    locate(target: INavigationTarget): IWizardLocation | undefined;
    /** Opens a place from the review step, remembering to come back, and puts the officer in the box given. */
    openFromReview(location: IWizardLocation, focusFieldId?: string): void;
    /** Sets what takes over a list's Add, or clears it. */
    setAddEntry(addEntry: IWizardAddEntry | undefined): void;
    /** Lays the report out as given. */
    setLayout(layout: FormLayout): void;
    /** Opens or closes review cards, remembered for when the review shows again. */
    setReviewCardsOpen(keys: ReadonlyArray<string>, isOpen: boolean): void;
    /** Shows a page, or a box on it, on its step, and puts the officer in the box; nothing moves for one no step shows. */
    showTarget(target: INavigationTarget): void;
}

/** Names the layout controller. */
export const ILayoutController = createController<ILayoutController>("layout");

/** What the layout controller holds. */
interface ILayoutControllerState {
    /** The host's Add for a list step, or undefined for the form's own. */
    readonly addEntry?: IWizardAddEntry;
    /** The box to put the officer in once its step is drawn, or undefined when there is none waiting. */
    readonly focusFieldId?: string;
    /** The list entry open, and the step within it, or undefined when none is. */
    readonly instance?: IWizardInstancePosition;
    /** Whether the step showing was opened from the review, so it offers Back to review. */
    readonly isFromReview: boolean;
    /** How the report is laid out. */
    readonly layout: FormLayout;
    /** Which of the review's cards are open, by key. */
    readonly reviewCards: ReadonlyMap<string, boolean>;
    /** The row of a section collection showing. */
    readonly rowIndex: number;
    /** The wizard step showing. */
    readonly stepIndex: number;
}

/** Holds a report's layout, and the wizard's step. */
@RegisterController(ILayoutController, { dependencies: [IFormController, INavigationController] })
export class LayoutController extends Controller<ILayoutControllerState> implements ILayoutController {
    protected readonly initialState: ILayoutControllerState = { isFromReview: false, layout: "paper", reviewCards: new Map(), rowIndex: 0, stepIndex: 0 };

    get addEntry(): IWizardAddEntry | undefined {
        return this.current.addEntry;
    }

    get focusFieldId(): string | undefined {
        return this.current.focusFieldId;
    }

    get instance(): IWizardInstancePosition | undefined {
        return this.current.instance;
    }

    get isFromReview(): boolean {
        return this.current.isFromReview;
    }

    get layout(): FormLayout {
        return this.current.layout;
    }

    get reviewCards(): ReadonlyMap<string, boolean> {
        return this.current.reviewCards;
    }

    get rowIndex(): number {
        return this.current.rowIndex;
    }

    get stepIndex(): number {
        return this.current.stepIndex;
    }

    backToReview(): void {
        this.goToStep(this.getSteps().length - 1);
    }

    clearFocus(): void {
        this.setState({ focusFieldId: undefined });
    }

    closeInstance(): void {
        if (this.instance) {
            this.setState({ instance: undefined, rowIndex: 0 });
            this.reportStep();
        }
    }

    editInstance(pageId: string, stepIndex = 0): void {
        this.setState({ instance: { pageId, stepIndex }, rowIndex: 0 });
        this.reportStep();
    }

    getAnswers(steps: ReadonlyArray<IWizardSectionStep>): Array<IWizardAnswer> {
        const form = this.manager.getFormController().form;

        return steps.flatMap(step => {
            const page = form.getPages().find(candidate => candidate.id === step.pageId);
            if (!page) {
                return [];
            }

            const fields = step.section.children.filter((child): child is FieldDefinition<FieldModel<TValueType>> => child instanceof FieldDefinition && child.valueType !== HiddenFieldModel);
            const section = step.section;
            // a collection's rows each named and numbered
            const rows = section instanceof SectionCollectionDefinition
                ? page.get<SectionCollection<SectionModel>>(section).getSections<SectionModel>().map((row, index) => ({ prefix: `${section.itemTitle} ${index + 1} · `, row }))
                : [{ prefix: "", row: page.get<SectionModel>(section) }];

            return rows.flatMap(({ prefix, row }) => fields.flatMap(definition => {
                const value = this.describeValue(row.get<FieldModel<TValueType>>(definition));
                return value === undefined ? [] : [{ label: `${prefix}${definition.label}`, value }];
            }));
        });
    }

    getSteps(): Array<WizardStep> {
        const form = this.manager.getFormController().form;
        const pages = form.getPages();
        const listed = new Set<PageDefinition>();
        const steps: Array<WizardStep> = [];

        for (const pageId of this.manager.getController<INavigationController>(INavigationController).pageIds) {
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
        this.setState({ rowIndex: index });
    }

    goToStep(index: number): void {
        const next = Math.max(0, Math.min(index, this.getSteps().length - 1));

        // going to the step showing keeps its row
        if (next !== this.stepIndex || this.instance || this.isFromReview) {
            this.setState({ instance: undefined, isFromReview: false, rowIndex: 0, stepIndex: next });
            this.reportStep();
        }
    }

    locate(target: INavigationTarget): IWizardLocation | undefined {
        const placement = target.fieldId ? this.manager.getFormController().locator.placements.get(target.fieldId) : undefined;

        if (target.fieldId && !placement) {
            return undefined;
        }

        const section = placement?.definition.getSectionDefinition();
        const pageId = placement?.pageId ?? target.pageId;
        const rowIndex = section instanceof SectionCollectionDefinition ? placement!.sectionOrdinal : 0;

        // a shared section holds the same on every page, so its one step shows a copy on any of them
        const shows = (step: IWizardSectionStep): boolean => section
            ? step.section === section && (step.pageId === pageId || section.isShared)
            : step.pageId === pageId;

        for (const [stepIndex, step] of this.getSteps().entries()) {
            if (step.kind === "section" && shows(step)) {
                return { rowIndex, stepIndex };
            }

            for (const instance of step.kind === "list" ? step.instances : []) {
                const inner = instance.steps.findIndex(shows);

                if (inner >= 0) {
                    return { instance: { pageId: instance.pageId, stepIndex: inner }, rowIndex, stepIndex };
                }
            }
        }

        return undefined;
    }

    openFromReview(location: IWizardLocation, focusFieldId?: string): void {
        this.moveTo(location, true, focusFieldId);
    }

    reset(): void {
        // the new report's first step is where it opens, not a step the officer moved to; paper or wizard stays as chosen
        this.forgetChange("step");
        this.setState({ addEntry: undefined, focusFieldId: undefined, instance: undefined, isFromReview: false, reviewCards: new Map(), rowIndex: 0, stepIndex: 0 });
        this.reportStep();
    }

    setAddEntry(addEntry: IWizardAddEntry | undefined): void {
        this.setState({ addEntry });
    }

    setLayout(layout: FormLayout): void {
        // the layout the host opens the report in is only remembered: the first value seen
        this.reportChange("layout", layout, { kind: "layout-changed", from: this.layout, to: layout });

        if (layout !== this.layout) {
            // the step the new layout opens on is said by the layout change
            this.forgetChange("step");
            this.setState({ layout });
        }

        this.reportStep();
    }

    setReviewCardsOpen(keys: ReadonlyArray<string>, isOpen: boolean): void {
        // a new map, so whoever reads it sees the change
        this.setState({ reviewCards: new Map([...this.reviewCards, ...keys.map(key => [key, isOpen] as const)]) });
    }

    showTarget(target: INavigationTarget): void {
        const location = this.locate(target);

        if (location) {
            this.moveTo(location, false, target.fieldId);
        }
    }

    /** The step showing, by name. */
    private describeStep(): IWizardStepFocus {
        const step = this.getSteps()[this.stepIndex];
        const instance = this.instance;
        const entry = step?.kind === "list" && instance ? step.instances.find(candidate => candidate.pageId === instance.pageId) : undefined;

        return {
            step: step?.title ?? "",
            ...(entry && instance ? { entry: entry.title, entryStep: entry.steps[instance.stepIndex]?.title } : {})
        };
    }

    /** What a filled box shows: an option's description, Yes for a ticked box, "Drawing" for a picture, the text as typed; undefined when empty. */
    private describeValue(field: FieldModel<TValueType>): string | undefined {
        if (field.getIsEmpty()) {
            return undefined;
        }

        const value = field.getValue();
        const describe = (item: unknown): string => isOptionValue(item) ? (item.description || item.value) : isExternalContent(item) ? "Drawing" : item === true ? "Yes" : String(item);

        return Array.isArray(value) ? value.map(describe).join(", ") : describe(value);
    }

    /** The paired link the definition is an end of, if any. */
    private findPairedLink(definition: PageDefinition): IPageLink | undefined {
        return this.manager.getFormController().form.pageLinks.find(link => link.isPaired && [link.from.getPageDefinition(), link.to.getPageDefinition()].includes(definition));
    }

    /** Moves to a place in one change, remembering whether it came from the review, and which box to put the officer in. */
    private moveTo(location: IWizardLocation, isFromReview: boolean, focusFieldId?: string): void {
        this.setState({ focusFieldId, instance: location.instance, isFromReview, rowIndex: location.rowIndex, stepIndex: location.stepIndex });
        this.reportStep();
    }

    /** Reports a different wizard step coming into view; paper has no steps, and a row of a collection is not one. */
    private reportStep(): void {
        if (this.layout === "wizard") {
            this.reportChange("step", `${this.stepIndex}:${this.instance?.pageId ?? ""}:${this.instance?.stepIndex ?? ""}`, { kind: "step-focused", ...this.describeStep() });
        }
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
                // a pair is described by the page that leads it
                summary: page.getSummary(),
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
