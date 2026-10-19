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

/** A step showing one section of one page. */
export interface IWizardSectionStep {
    readonly kind: "section";
    readonly pageId: string;
    readonly section: SectionDefinition | SectionCollectionDefinition;
    readonly title: string;
}

export type WizardStep = IWizardListStep | IWizardSectionStep;

/** The kinds of wizard step: a list of a repeating page's entries, or one section. */
export type WizardStepKind = WizardStep["kind"];

/** Defines a controller that holds how a report is laid out and, in the wizard layout, the step showing. */
export interface ILayoutController extends IController {
    /** The entry being filled in from a list step; undefined while a list or a section step shows. */
    readonly instance?: IWizardInstancePosition;
    readonly layout: FormLayout;
    /** The step showing in the wizard layout, counting from zero. */
    readonly stepIndex: number;

    /** Goes back from an entry to its list. */
    closeInstance(): void;
    /** Opens an entry of the list step showing, at one of its steps. */
    editInstance(pageId: string, stepIndex?: number): void;
    /** The wizard's steps, following the tabs: a page's sections in turn, and a repeating page, with its partner, as one list. */
    getSteps(): Array<WizardStep>;
    /** Shows the step at the position, held to the steps there are, and closes any entry. */
    goToStep(index: number): void;
    /** Lays the report out as given. */
    setLayout(layout: FormLayout): void;
}

/** Holds a report's layout, and the wizard's step. */
@RegisterController(ControllerKey.layout)
export class LayoutController extends Controller implements ILayoutController {
    private _instance?: IWizardInstancePosition;
    private _layout: FormLayout = "paper";
    private _stepIndex = 0;

    get instance(): IWizardInstancePosition | undefined {
        return this._instance;
    }

    get layout(): FormLayout {
        return this._layout;
    }

    get stepIndex(): number {
        return this._stepIndex;
    }

    closeInstance(): void {
        if (this._instance) {
            this._instance = undefined;
            this.emitChanged();
        }
    }

    editInstance(pageId: string, stepIndex = 0): void {
        this._instance = { pageId, stepIndex };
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

            steps.push({
                instances: form.getPagesFor(definition).map(page => this.getInstance(page, link)),
                kind: "list",
                pageDefinition: definition,
                title: [definition, partner].filter(end => !!end).map(end => end.title).join(" & ")
            });
        }

        return steps;
    }

    goToStep(index: number): void {
        const next = Math.max(0, Math.min(index, this.getSteps().length - 1));

        if (next !== this._stepIndex || this._instance) {
            this._stepIndex = next;
            this._instance = undefined;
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
        this._instance = undefined;
        this._layout = "paper";
        this._stepIndex = 0;
    }

    /** The paired link the definition is an end of, if any. */
    private findPairedLink(definition: PageDefinition): IPageLink | undefined {
        return this.manager.getFormController().form.pageLinks.find(link => link.isPaired && [link.from.getPageDefinition(), link.to.getPageDefinition()].includes(definition));
    }

    /** A repeating page and the pages paired with it, as one entry titled by each one's number. */
    private getInstance(page: PageModel, link?: IPageLink): IWizardInstance {
        const form = this.manager.getFormController().form;
        const members = [page, ...(link ? form.getLinkedPages(link, page) : [])];
        const numbered = (member: PageModel) => `${member.getDefinition<PageDefinition>().title} ${form.getPagesFor(member.getDefinition()).indexOf(member) + 1}`;

        return {
            pageId: page.id!,
            steps: members.flatMap(member => this.getSectionSteps(member.id!, member.getDefinition())),
            title: members.map(numbered).join(" · ")
        };
    }

    /** A page's sections with a field to fill, a step each. */
    private getSectionSteps(pageId: string, definition: PageDefinition): Array<IWizardSectionStep> {
        return (definition.children as Array<SectionDefinition | SectionCollectionDefinition>)
            .filter(section => this.hasFieldToFill(section))
            .map(section => ({ kind: "section", pageId, section, title: section.title }));
    }

    /** Whether a section has a field the officer fills, rather than only hidden ones, such as a person's link to a unit. */
    private hasFieldToFill(section: SectionDefinition | SectionCollectionDefinition): boolean {
        return section.children.some(child => child instanceof FieldDefinition && child.valueType !== HiddenFieldModel);
    }
}
