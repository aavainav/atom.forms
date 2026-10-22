import { Definition } from "./definition";
import { Entity, IEntity, IEntityCreateOptions } from "./entity";
import { FieldModel, TValueType } from "./field";
import { FieldDefinition } from "./field-definition";
import { AssignNumber } from "./numbering";
import { SectionCollection } from "./section-collection";
import { SectionCollectionDefinition } from "./section-collection-definition";
import { SectionDefinition } from "./section-definition";
import { SectionModel } from "./section";
import { withChanges } from "../utils/clone";
import { Dropzone, DropzoneConstructor } from "./import/dropzone";

/** A page's child is either an ordinary section, holding one instance, or a section collection, holding a fixed number of them. */
type PageChildDefinition = SectionDefinition | SectionCollectionDefinition;

export type PageModelConstructor<T extends PageModel> = new (options: IEntityCreateOptions) => T;

/** Describes the raw shape of a page. */
export interface IPage extends IEntity<Definition> {
    /** The name of the page. */
    readonly name: string;
    /** A human-readable description of the page. */
    readonly description?: string;

    /** The dropzones registered on this page, keyed by the dropzone type that produced them. */
    readonly dropzones: ReadonlyMap<DropzoneConstructor, Dropzone>;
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
    /** Returns the page with a number asked for each of its empty boxes the host numbers; rejects, changing nothing, when one can't be had. */
    assignNumbers(assign: AssignNumber, pageOrdinal: number): Promise<this>;
    /** Gets the child entity registered for the specified section, or section collection, definition. */
    get<TValue>(definition: PageChildDefinition): TValue;
    /** Gets the dropzone registered for the specified dropzone type. */
    getDropzone<TDropzone extends Dropzone>(dropzoneType: DropzoneConstructor<TDropzone>): TDropzone;
    /** Gets every dropzone registered on the page. */
    getDropzones(): Array<Dropzone>;
    /** Gets every field on the page that matches the specified field definition. */
    getFields<TField>(fieldDefinition: FieldDefinition<FieldModel<TValueType>>): Array<TField>;
    /** The numbers the host gave the page's boxes, for when the page is removed. */
    getHostNumbers(): Array<string>;
    /** A few words on what the page holds, such as a charge's code and description, for a list of entries; none by default. */
    getSummary(): string | undefined;
    /** Returns a new page with the given dropzone registered under its own type. */
    setDropzone<TDropzone extends Dropzone>(dropzone: TDropzone): this;
    /** Returns a new page with the given name. */
    setName(name: string): this;
}

/** Represents a model for a page, extending `Entity` with a section definition. */
export class PageModel extends Entity<PageChildDefinition> implements IPageModel {
    public readonly name: string;
    public readonly description?: string;

    public readonly dropzones: ReadonlyMap<DropzoneConstructor, Dropzone> = new Map<DropzoneConstructor, Dropzone>();

    public async initialize(): Promise<this> {
        // Initialization logic if needed
        return this;
    }

    public async assignNumbers(assign: AssignNumber, pageOrdinal: number): Promise<this> {
        let page = this;

        for (const sectionDefinition of this.getChildDefinitions()) {
            const value = page.get<SectionModel | SectionCollection<SectionModel>>(sectionDefinition);
            const sections = value instanceof SectionCollection ? value.getSections<SectionModel>() : [value];
            const numbered: Array<SectionModel> = [];

            // one at a time, so the host deals them in the order the page holds them
            for (const section of sections) {
                numbered.push(await this.assignSectionNumbers(section, assign, pageOrdinal));
            }

            if (numbered.some((section, index) => section !== sections[index])) {
                page = page.set(sectionDefinition, value instanceof SectionCollection
                    ? numbered.reduce((collection, section, index) => collection.replace(index, section), value)
                    : numbered[0]);
            }
        }

        return page;
    }

    public get<TValue>(definition: PageChildDefinition): TValue {
        return super.get<TValue>(definition);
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

    public getHostNumbers(): Array<string> {
        return this.getChildDefinitions().flatMap(sectionDefinition => {
            const value = this.get<SectionModel | SectionCollection<SectionModel>>(sectionDefinition);
            const sections = value instanceof SectionCollection ? value.getSections<SectionModel>() : [value];

            return sections.flatMap(section => section.getChildDefinitions()
                .filter(field => field.numberedBy === "host" && !section.get<FieldModel<TValueType>>(field).getIsEmpty())
                .map(field => String(section.get<FieldModel<TValueType>>(field).getValue())));
        });
    }

    public getSummary(): string | undefined {
        return undefined;
    }

    public setDropzone<TDropzone extends Dropzone>(dropzone: TDropzone): this {
        const dropzones = new Map(this.dropzones).set(dropzone.constructor as DropzoneConstructor, dropzone);
        return withChanges(this, { dropzones });
    }

    public setName(name: string): this {
        return withChanges(this, { name });
    }

    /** Returns the section with a number asked for each of its empty boxes the host numbers, or the same section when it has none to fill. */
    private async assignSectionNumbers(section: SectionModel, assign: AssignNumber, pageOrdinal: number): Promise<SectionModel> {
        let numbered = section;

        for (const field of section.getChildDefinitions()) {
            if (field.numberedBy === "host" && numbered.get<FieldModel<TValueType>>(field).getIsEmpty()) {
                const number = await assign({ page: this.name, pageOrdinal });
                numbered = numbered.set(field, numbered.get<FieldModel<TValueType>>(field).setValue(number));
            }
        }

        return numbered;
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
}
