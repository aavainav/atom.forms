import { FieldModel, TValueType } from "./field";
import { FieldDefinition } from "./field-definition";
import { FormModel } from "./form";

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

/** Where a field instance sits in a form: the definition it was made from, and the page it is on. */
export interface IFieldPlacement {
    /** The definition the field was made from, which leads up to its section and page definitions. */
    readonly definition: FieldDefinition<FieldModel<TValueType>>;
    /** The id of the page instance the field is on. */
    readonly pageId: string;
    /** Which of the page definition's pages this is, counting from zero. */
    readonly pageOrdinal: number;
    /** Which of a section collection's repeated instances this is, counting from zero. Always 0 for a field in an ordinary section. */
    readonly sectionOrdinal: number;
}

/** A field instance found on the form, and the page instance it is on. */
export interface IFieldTarget {
    /** The field's id, which is also the DOM id of its input. */
    readonly fieldId: string;
    /** The id of the page instance the field is on. */
    readonly pageId: string;
}

/** The source of truth for where fields sit on a form; finds them by location, since a field's id is new on every load. */
export interface IFieldLocator {
    /** Where each field sits, by the field's id. */
    readonly placements: ReadonlyMap<string, IFieldPlacement>;

    /** Finds the field at a location; nothing when the form no longer has it. */
    find(location: IFieldLocation): IFieldTarget | undefined;
    /** The ids of the fields on a page instance, in form order. */
    getFieldIds(pageId: string): Array<string>;
    /** Locates a field by its id; nothing for an id the form does not hold. */
    locate(fieldId: string): IFieldLocation | undefined;
}

/** The walk over a form's fields, kept until a page is added or removed. */
interface IPlacementCache {
    /** The ids of the form's pages when the walk was made. */
    readonly pageIds: ReadonlyArray<string>;
    /** Where each field sits, by the field's id. */
    readonly placements: ReadonlyMap<string, IFieldPlacement>;
}

export class FieldLocator implements IFieldLocator {
    private cache?: IPlacementCache;

    constructor(private readonly getForm: () => FormModel<any>) {
    }

    get placements(): ReadonlyMap<string, IFieldPlacement> {
        // field ids survive edits, so the walk is only redone when a page is added or removed
        const form = this.getForm();
        const pageIds = form.getPages().map(page => page.id!);

        if (!this.cache || this.isStale(this.cache, pageIds)) {
            this.cache = { pageIds, placements: form.getFieldPlacements() };
        }

        return this.cache.placements;
    }

    public find(location: IFieldLocation): IFieldTarget | undefined {
        for (const [fieldId, placement] of this.placements) {
            if (this.isAt(placement, location)) {
                return { fieldId, pageId: placement.pageId };
            }
        }

        return undefined;
    }

    public getFieldIds(pageId: string): Array<string> {
        return [...this.placements].filter(([, placement]) => placement.pageId === pageId).map(([fieldId]) => fieldId);
    }

    public locate(fieldId: string): IFieldLocation | undefined {
        const placement = this.placements.get(fieldId);
        return placement && this.toLocation(placement);
    }

    private isAt(placement: IFieldPlacement, location: IFieldLocation): boolean {
        const found = this.toLocation(placement);

        return found.field === location.field && found.page === location.page && found.pageOrdinal === location.pageOrdinal
            && found.section === location.section && found.sectionOrdinal === location.sectionOrdinal;
    }

    private isStale(cache: IPlacementCache, pageIds: ReadonlyArray<string>): boolean {
        return cache.pageIds.length !== pageIds.length || cache.pageIds.some((pageId, index) => pageId !== pageIds[index]);
    }

    private toLocation(placement: IFieldPlacement): IFieldLocation {
        const section = placement.definition.getSectionDefinition();

        return {
            field: placement.definition.name,
            page: section.getPageDefinition().name,
            pageOrdinal: placement.pageOrdinal,
            section: section.name,
            sectionOrdinal: placement.sectionOrdinal
        };
    }
}
