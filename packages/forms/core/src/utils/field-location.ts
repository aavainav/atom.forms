import { INavigationTarget } from "../controllers/navigation-controller";
import { FormModel } from "../models/form";

/** Where a field sits, by names and positions that stay the same across loads, where its id does not. */
export interface IFieldLocation {
    /** The name of the field's definition. */
    readonly field: string;
    /** The name of its page's definition. */
    readonly page: string;
    /** Which of that definition's pages it is on, counting from zero. */
    readonly pageOrdinal: number;
    /** The name of its section's definition. */
    readonly section: string;
    /** Which of a section collection's instances it is in, counting from zero; 0 in an ordinary section. */
    readonly sectionOrdinal: number;
}

/** Locates a field instance by its id; nothing for an id the form does not hold. */
export function locateField(form: FormModel<any>, fieldId: string): IFieldLocation | undefined {
    const placement = form.getFieldPlacements().get(fieldId);
    const section = placement?.definition.getSectionDefinition();

    return placement && section && {
        field: placement.definition.name,
        page: section.getPageDefinition().name,
        pageOrdinal: placement.pageOrdinal,
        section: section.name,
        sectionOrdinal: placement.sectionOrdinal
    };
}

/** Finds the field at a location, as a target to navigate to; nothing when the form no longer has it. */
export function findField(form: FormModel<any>, location: IFieldLocation): INavigationTarget | undefined {
    for (const [fieldId, placement] of form.getFieldPlacements()) {
        const found = locateField(form, fieldId);

        if (found && found.field === location.field && found.page === location.page && found.pageOrdinal === location.pageOrdinal
            && found.section === location.section && found.sectionOrdinal === location.sectionOrdinal) {
            return { fieldId, pageId: placement.pageId };
        }
    }

    return undefined;
}
