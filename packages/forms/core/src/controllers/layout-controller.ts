import { IController, Controller, ControllerKey } from "./controller";
import { RegisterController } from "./controller-registry";

import { FieldDefinition } from "../models/field-definition";
import { HiddenFieldModel } from "../models/hidden-field";
import { SectionCollectionDefinition } from "../models/section-collection-definition";
import { SectionDefinition } from "../models/section-definition";

/** How a report's pages are laid out: as the paper form, or a section at a time. */
export type FormLayout = "paper" | "wizard";

/** One step of the wizard layout: one section of one page. */
export interface IWizardStep {
    /** The page the section is on. */
    readonly pageId: string;
    /** The section's definition, which marks it on the page. */
    readonly section: SectionDefinition | SectionCollectionDefinition;
    /** What the step is headed, such as "Vehicle", or "Vehicle · Page 2" on a page that repeats. */
    readonly title: string;
}

/** Defines a controller that holds how a report is laid out and, in the wizard layout, the step showing. */
export interface ILayoutController extends IController {
    readonly layout: FormLayout;
    /** The step showing in the wizard layout, counting from zero. */
    readonly stepIndex: number;

    /** The wizard's steps: each page in tab order, then each of its sections with a field to fill, in definition order. */
    getSteps(): Array<IWizardStep>;
    /** Shows the step at the position, held to the steps there are. */
    goToStep(index: number): void;
    /** Lays the report out as given. */
    setLayout(layout: FormLayout): void;
}

/** Holds a report's layout, and the wizard's step. */
@RegisterController(ControllerKey.layout)
export class LayoutController extends Controller implements ILayoutController {
    private _layout: FormLayout = "paper";
    private _stepIndex = 0;

    get layout(): FormLayout {
        return this._layout;
    }

    get stepIndex(): number {
        return this._stepIndex;
    }

    getSteps(): Array<IWizardStep> {
        const form = this.manager.getFormController().form;
        const pages = form.getPages();

        return this.manager.getNavigationController().pageIds.flatMap(pageId => {
            const page = pages.find(candidate => candidate.id === pageId);
            const pageDefinition = page && form.getChildDefinitions().find(definition => form.getPagesFor(definition).includes(page));

            if (!page || !pageDefinition) {
                return [];
            }

            // a page that repeats says which of its pages a step is on
            const siblings = form.getPagesFor(pageDefinition);
            const where = siblings.length > 1 ? ` · Page ${siblings.indexOf(page) + 1}` : "";

            return (pageDefinition.children as Array<SectionDefinition | SectionCollectionDefinition>)
                .filter(section => this.hasFieldToFill(section))
                .map(section => ({ pageId, section, title: `${section.title}${where}` }));
        });
    }

    goToStep(index: number): void {
        const next = Math.max(0, Math.min(index, this.getSteps().length - 1));

        if (next !== this._stepIndex) {
            this._stepIndex = next;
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
        this._layout = "paper";
        this._stepIndex = 0;
    }

    /** Whether a section has a field the officer fills, rather than only hidden ones, such as a person's link to a unit. */
    private hasFieldToFill(section: SectionDefinition | SectionCollectionDefinition): boolean {
        return section.children.some(child => child instanceof FieldDefinition && child.valueType !== HiddenFieldModel);
    }
}
