import { Definition } from "./definition";
import { Entity, IEntity, IEntityCreateOptions } from "./entity";
import { FieldModel, TValueType } from "./field";
import { FieldDefinition } from "./field-definition";
import { AssignNumber } from "./numbering";
import { IPagePosition } from "./page";
import { withChanges } from "../utils/clone";

export type SectionModelConstructor<T> = new (options: IEntityCreateOptions) => T;

/** Describes the raw shape of a section. */
export interface ISection extends IEntity<Definition> {
    /** The name of the section. */
    readonly name: string;
}

/** Which section: its definition's name and, in a section collection, which row, counting from zero; 0 in an ordinary section. */
export interface ISectionPosition {
    /** The name of the section's definition. */
    readonly section: string;
    /** Which row of a section collection, counting from zero; 0 in an ordinary section. */
    readonly sectionOrdinal: number;
}

/** Defines the model of a section within a page. */
export interface ISectionModel extends ISection {
    /** Returns the section with a number asked for each blank box the host numbers; the first the host can't give ends it, keeping those it gave. */
    assignNumbers(assign: AssignNumber, page: IPagePosition): Promise<this>;
    /** Returns the section with every field the form numbers set back to its default, or the same section when they already are. */
    clearAutoNumbered(): this;
    /** Returns the section with its assigned numbers blanked: those given, or every one. */
    clearAssignedNumbers(numbers?: ReadonlyArray<string>): this;
    /** Returns the section with each blank box the host numbers filled from the same box on the section given, where that one holds a number. */
    copyAssignedNumbers(from: SectionModel): this;
    /** Gets the child entity registered for the specified field definition. */
    get<TField>(fieldDefinition: FieldDefinition<FieldModel<TValueType>>): TField;
    /** The numbers the host assigned the section's boxes. */
    getAssignedNumbers(): Array<string>;
    /** Whether the section holds any answer, apart from the numbered boxes, the form's or the host's. */
    getIsFilled(): boolean;
    /** The labels of the boxes still waiting for the host's number, such as "Ticket number"; empty when none are. */
    getUnassignedNumbers(): Array<string>;
    /** Returns a new section with the given name. */
    setName(name: string): this;
}

/** Represents a model for a section within a page. */
export class SectionModel extends Entity<FieldDefinition<FieldModel<TValueType>>> implements ISectionModel {
    public readonly name: string;

    public async assignNumbers(assign: AssignNumber, page: IPagePosition): Promise<this> {
        let section = this;

        for (const field of this.getAssignedFields().filter(field => this.get<FieldModel<TValueType>>(field).getIsEmpty())) {
            try {
                section = section.set(field, section.get<FieldModel<TValueType>>(field).setValue(await assign(page)));
            } catch {
                // the host refused one, so it isn't asked for the rest; the box stays blank
                break;
            }
        }

        return section;
    }

    /** Returns the section with every field the form numbers set back to its default, or the same section when they already are -- as `numberPages` must, to publish nothing for a form that has not moved. */
    public clearAutoNumbered(): this {
        return this.getChildDefinitions()
            // a host's number is given once and kept; only the form's own numbers move
            .filter(field => field.numberedBy === "form" && !this.get<FieldModel<TValueType>>(field).getIsEmpty())
            .reduce((section, field) => section.set(field, section.get<FieldModel<TValueType>>(field).setDefaultValue()), this);
    }

    public clearAssignedNumbers(numbers?: ReadonlyArray<string>): this {
        return this.getAssignedFields()
            .filter(field => {
                const model = this.get<FieldModel<TValueType>>(field);
                return !model.getIsEmpty() && (!numbers || numbers.includes(String(model.getValue())));
            })
            .reduce((section, field) => section.set(field, section.get<FieldModel<TValueType>>(field).setValue("")), this);
    }

    public copyAssignedNumbers(from: SectionModel): this {
        return this.getAssignedFields()
            .filter(field => this.get<FieldModel<TValueType>>(field).getIsEmpty() && !from.get<FieldModel<TValueType>>(field).getIsEmpty())
            .reduce((section, field) => section.set(field, section.get<FieldModel<TValueType>>(field).setValue(from.get<FieldModel<TValueType>>(field).getValue())), this);
    }

    public get<TField>(fieldDefinition: FieldDefinition<FieldModel<TValueType>>): TField {
        return super.get<TField>(fieldDefinition);
    }

    public getAssignedNumbers(): Array<string> {
        return this.getAssignedFields()
            .map(field => this.get<FieldModel<TValueType>>(field))
            .filter(model => !model.getIsEmpty())
            .map(model => String(model.getValue()));
    }

    /** Whether the section holds any answer, apart from the numbered boxes, the form's or the host's; a row counts once someone has been written into it. */
    public getIsFilled(): boolean {
        return this.getChildDefinitions().some(field => !field.numberedBy && !this.get<FieldModel<TValueType>>(field).getIsEmpty());
    }

    public getUnassignedNumbers(): Array<string> {
        return this.getAssignedFields().filter(field => this.get<FieldModel<TValueType>>(field).getIsEmpty()).map(field => field.label);
    }

    public setName(name: string): this {
        return withChanges(this, { name });
    }

    /** The section's boxes the host numbers. */
    private getAssignedFields(): Array<FieldDefinition<FieldModel<TValueType>>> {
        return this.getChildDefinitions().filter(field => field.numberedBy === "host");
    }
}
