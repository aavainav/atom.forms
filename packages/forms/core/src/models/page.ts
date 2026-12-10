import { Definition } from "./definition";
import { Entity, IEntity, IEntityCreateOptions } from "./entity";
import { FieldModel, TValueType } from "./field";
import { AnyFieldDefinition, FieldDefinition } from "./field-definition";
import { AssignNumber } from "./numbering";
import { SectionCollection } from "./section-collection";
import { SectionCollectionDefinition } from "./section-collection-definition";
import { SectionDefinition } from "./section-definition";
import { SectionModel } from "./section";
import { withChanges } from "../utils/clone";
import { Dropzone, DropzoneConstructor } from "./import/dropzone";

/** A page's child is either an ordinary section, holding one instance, or a section collection, holding a fixed number of them. */
type PageChildDefinition = SectionDefinition | SectionCollectionDefinition;

/** Changes one section of a page, or one row of a collection. */
type ChangeSection = (section: SectionModel, definition: PageChildDefinition, row: number) => SectionModel;

export type PageModelConstructor<T extends PageModel> = new (options: IEntityCreateOptions) => T;

/** Describes the raw shape of a page. */
export interface IPage extends IEntity<Definition> {
    /** The name of the page. */
    readonly name: string;
    /** A human-readable description of the page. */
    readonly description?: string;

    /** The dropzones registered on this page, keyed by the dropzone type that produced them. */
    readonly dropzones: ReadonlyMap<DropzoneConstructor, Dropzone>;
    /** Whether the page's shared sections are locked, their boxes closed for the page, as an additional page's are on a form that locks those; the form controller keeps it. */
    readonly isLocked: boolean;
}

/** Which page: its definition's name and where it sits among that definition's pages, counting from zero. */
export interface IPagePosition {
    /** The name of the page's definition, such as "front-page". */
    readonly page: string;
    /** Where the page sits among its definition's pages, counting from zero. */
    readonly pageOrdinal: number;
}

/** Defines the model of a page. */
export interface IPageModel extends IPage {
    /** Creates and initializes the page's sections. */
    initialize(): Promise<this>;
    /** Returns the page with a number asked for each blank box the host numbers, in the order it holds them; the first the host can't give ends it, keeping those it gave. */
    assignNumbers(assign: AssignNumber, pageOrdinal: number): Promise<this>;
    /** Returns the page with its assigned numbers blanked: those given, or every one. */
    clearAssignedNumbers(numbers?: ReadonlyArray<string>): this;
    /** Returns the page with each blank box the host numbers filled from the same box on the page given. */
    copyAssignedNumbers(from: PageModel): this;
    /** Gets the child entity registered for the specified section, or section collection, definition. */
    get<TValue>(definition: PageChildDefinition): TValue;
    /** The numbers the host assigned the page's boxes, for when the page is removed. */
    getAssignedNumbers(): Array<string>;
    /** Gets the dropzone registered for the specified dropzone type. */
    getDropzone<TDropzone extends Dropzone>(dropzoneType: DropzoneConstructor<TDropzone>): TDropzone;
    /** Gets every dropzone registered on the page. */
    getDropzones(): Array<Dropzone>;
    /** Gets every field on the page that matches the specified field definition. */
    getFields<TField>(fieldDefinition: FieldDefinition<FieldModel<TValueType>>): Array<TField>;
    /** A few words on what the page holds, such as a charge's code and description, for a list of entries; none by default. */
    getSummary(): string | undefined;
    /** The labels of the page's boxes still waiting for the host's number; empty when none are. */
    getUnassignedNumbers(): Array<string>;
    /** Returns a new page with the given dropzone registered under its own type. */
    setDropzone<TDropzone extends Dropzone>(dropzone: TDropzone): this;
    /** Returns the page locked or not, its shared sections' boxes closed for it or reopened; the same page when it already is. */
    setIsLocked(isLocked: boolean): this;
    /** Returns a new page with the given name. */
    setName(name: string): this;
}

/** Represents a model for a page, extending `Entity` with a section definition. */
export class PageModel extends Entity<PageChildDefinition> implements IPageModel {
    public readonly name: string;
    public readonly description?: string;

    public readonly dropzones: ReadonlyMap<DropzoneConstructor, Dropzone> = new Map<DropzoneConstructor, Dropzone>();
    public readonly isLocked: boolean = false;

    public async initialize(): Promise<this> {
        // Initialization logic if needed
        return this;
    }

    public async assignNumbers(assign: AssignNumber, pageOrdinal: number): Promise<this> {
        let page = this;

        // one at a time, so the host deals them in the order the page holds them
        for (const definition of this.getChildDefinitions()) {
            for (const [row, section] of this.getRows(definition).entries()) {
                const numbered = await section.assignNumbers(assign, { page: this.name, pageOrdinal });
                page = page.setRow(definition, row, numbered);

                // a section left waiting was refused, so no more are asked for
                if (numbered.getUnassignedNumbers().length > 0) {
                    return page;
                }
            }
        }

        return page;
    }

    public clearAssignedNumbers(numbers?: ReadonlyArray<string>): this {
        return this.changeSections(section => section.clearAssignedNumbers(numbers));
    }

    public copyAssignedNumbers(from: PageModel): this {
        return this.changeSections((section, definition, row) => section.copyAssignedNumbers(from.getRows(definition)[row]));
    }

    public get<TValue>(definition: PageChildDefinition): TValue {
        return super.get<TValue>(definition);
    }

    public getAssignedNumbers(): Array<string> {
        return this.getSections().flatMap(section => section.getAssignedNumbers());
    }

    public getDropzone<TDropzone extends Dropzone>(dropzoneType: DropzoneConstructor<TDropzone>): TDropzone {
        const dropzone = this.dropzones.get(dropzoneType) as TDropzone | undefined;
        if (!dropzone) {
            throw new Error(`Dropzone ${dropzoneType.name} must be registered on page ${this.name} before accessing.`);
        }

        return dropzone;
    }

    public getDropzones(): Array<Dropzone> {
        return Array.from(this.dropzones.values());
    }

    public getFields<TField>(fieldDefinition: FieldDefinition<FieldModel<TValueType>>): Array<TField> {
        return this.getFieldsInPage<TField>(fieldDefinition);
    }

    public getSummary(): string | undefined {
        return undefined;
    }

    public getUnassignedNumbers(): Array<string> {
        return this.getSections().flatMap(section => section.getUnassignedNumbers());
    }

    public setDropzone<TDropzone extends Dropzone>(dropzone: TDropzone): this {
        const dropzones = new Map(this.dropzones).set(dropzone.constructor as DropzoneConstructor, dropzone);
        return withChanges(this, { dropzones });
    }

    public setIsLocked(isLocked: boolean): this {
        if (isLocked === this.isLocked) {
            return this;
        }

        // a locked page's shared sections are edited on the first page, so their boxes are closed here
        const page = this.changeSections((section, definition) => definition.isShared ? this.closeFields(section, isLocked) : section);
        return withChanges(page, { isLocked });
    }

    public setName(name: string): this {
        return withChanges(this, { name });
    }

    /** Returns the page with each section changed, every row of a collection included, or the same page when none changed. */
    private changeSections(change: ChangeSection): this {
        return this.getChildDefinitions().reduce((page, definition) =>
            page.getRows(definition).reduce((result, section, row) => result.setRow(definition, row, change(section, definition, row)), page), this);
    }

    /** Returns the section with every field closed or reopened for its page; each keeps its other reasons. */
    private closeFields(section: SectionModel, isClosed: boolean): SectionModel {
        return section.getChildDefinitions()
            .filter((child): child is AnyFieldDefinition => child instanceof FieldDefinition)
            .reduce((result, definition) => result.set(definition, result.get<FieldModel<TValueType>>(definition).setDisabled("page", isClosed)), section);
    }

    private getFieldsInPage<TField>(fieldDefinition: FieldDefinition<FieldModel<TValueType>>): Array<TField> {
        const value = this.get<SectionModel | SectionCollection<SectionModel>>(fieldDefinition.getSectionDefinition());
        if (!value) {
            return [];
        }

        // a field on a section collection has one value per section it repeats, not just the one
        const sections = value instanceof SectionCollection ? value.getSections<SectionModel>() : [value];

        return sections.map(section => section.get<TField>(fieldDefinition));
    }

    /** The sections a definition holds on the page: one, or a collection's rows. */
    private getRows(definition: PageChildDefinition): Array<SectionModel> {
        const value = this.get<SectionModel | SectionCollection<SectionModel>>(definition);
        return value instanceof SectionCollection ? value.getSections<SectionModel>() : [value];
    }

    /** Every section on the page, every row of a collection included. */
    private getSections(): Array<SectionModel> {
        return this.getChildDefinitions().flatMap(definition => this.getRows(definition));
    }

    /** Returns the page with one section, or one row of a collection, replaced; the same page when it is the one already there. */
    private setRow(definition: PageChildDefinition, row: number, section: SectionModel): this {
        const value = this.get<SectionModel | SectionCollection<SectionModel>>(definition);

        if (value instanceof SectionCollection) {
            return value.getSections<SectionModel>()[row] === section ? this : this.set(definition, value.replace(row, section));
        }

        return value === section ? this : this.set(definition, section);
    }
}
