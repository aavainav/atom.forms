import { FieldModel, TValueType } from "./field";
import { FieldDefinition } from "./field-definition";
import { FormModel } from "./form";
import { IPagePosition } from "./page";
import { ISectionPosition } from "./section";

/** Where a field sits, by names and positions that stay the same across loads, where its id does not: its page, its section, and the field. */
export interface IFieldLocation extends IPagePosition, ISectionPosition {
    /** The name of the field's definition. */
    readonly field: string;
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
    /** Gets the field with the given id as the form holds it now; nothing for an id the form does not hold. */
    getField(fieldId: string): FieldModel<TValueType> | undefined;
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

/** Reads the form as it stands now. */
export type ReadForm = () => FormModel<any>;

export class FieldLocator implements IFieldLocator {
    private cache?: IPlacementCache;

    constructor(private readonly getForm: ReadForm) {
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

    public getField(fieldId: string): FieldModel<TValueType> | undefined {
        const placement = this.placements.get(fieldId);
        const page = placement && this.getForm().getPages().find(held => held.id === placement.pageId);

        // a section collection's fields come in its order, so the field is the one at its section's ordinal
        return page?.getFields<FieldModel<TValueType>>(placement!.definition)[placement!.sectionOrdinal];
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
