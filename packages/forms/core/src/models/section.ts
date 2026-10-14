import { Definition } from "./definition";
import { Entity, EntityConstructor, IEntity } from "./entity";
import { FieldModel, TValueType } from "./field";
import { FieldDefinition } from "./field-definition";
import { withChanges } from "../utils/clone";

export type SectionModelConstructor<T> = new () => T;

/** Describes the raw shape of a section. */
export interface ISection extends IEntity<Definition> {
    /** The name of the section. */
    readonly name: string;
}

/** Defines the model of a section within a page. */
export interface ISectionModel extends ISection {
    /** Returns the section with every field the form numbers set back to its default, or the same section when they already are. */
    clearAutoNumbered(): this;
    /** Gets the child entity registered for the specified field definition. */
    get<TField>(fieldDefinition: FieldDefinition<FieldModel<TValueType>>): TField;
    /** Whether the section holds any answer, apart from the fields the form numbers. */
    getIsFilled(): boolean;
    /** Returns a new section with the given name. */
    setName(name: string): this;
}

/** Represents a model for a section within a page. */
export class SectionModel extends Entity<FieldDefinition<FieldModel<TValueType>>> implements ISectionModel {
    public readonly name: string;

    /** Returns the section with every field the form numbers set back to its default, or the same section when they already are -- as `numberPages` must, to publish nothing for a form that has not moved. */
    public clearAutoNumbered(): this {
        return this.getChildDefinitions()
            .filter(field => field.isAutoNumbered && !this.get<FieldModel<TValueType>>(field).getIsEmpty())
            .reduce((section, field) => section.set(field, section.get<FieldModel<TValueType>>(field).setDefaultValue()), this);
    }

    public get<TField>(fieldDefinition: FieldDefinition<FieldModel<TValueType>>): TField {
        return super.get<TField>(fieldDefinition);
    }

    /** Whether the section holds any answer, apart from the fields the form numbers; a row counts once someone has been written into it. */
    public getIsFilled(): boolean {
        return this.getChildDefinitions().some(field => !field.isAutoNumbered && !this.get<FieldModel<TValueType>>(field).getIsEmpty());
    }

    public setName(name: string): this {
        return withChanges(this, { name });
    }

    public static registerDefinition<TDefinition extends Definition>(ctor: EntityConstructor<TDefinition>, definition: Definition): void {
        Entity.registerDefinition(ctor, definition);
    }
}
