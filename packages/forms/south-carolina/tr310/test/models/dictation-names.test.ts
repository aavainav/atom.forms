import { describe, expect, it } from "vitest";
import { IDefinition, IFieldDefinition, FieldDefinition, HiddenFieldModel } from "@forms/core";

import { TR310FormSchema } from "../../src/models/tr310-form-schema";

/** A section and the boxes in it that take dictation. */
interface ISpokenSection {
    readonly name: string;
    readonly fields: ReadonlyArray<IFieldDefinition>;
}

const schema = new TR310FormSchema();

function isField(definition: IDefinition): definition is IFieldDefinition {
    return definition instanceof FieldDefinition;
}

/** Closed boxes (numbered by the form or the host) and hidden ids never take dictation. */
const sections: ReadonlyArray<ISpokenSection> = schema.formDefinition.children
    .flatMap(page => page.children)
    .map(section => ({
        name: section.name,
        fields: section.children.filter(isField).filter(field => !field.numberedBy && field.valueType !== HiddenFieldModel)
    }));

/** What dictation hears a box by, lower case. */
function namesOf(field: IFieldDefinition): Array<string> {
    return [...(field.dictationLabel ? [field.label] : []), ...field.dictationNames].map(name => name.toLowerCase());
}

describe("TR-310 dictation names", () => {
    /** A box heard by "1" or "2nd" would take that word out of any value spoken on its page. */
    it("hears no box by a bare number or ordinal", () => {
        const bare = sections.flatMap(section => section.fields)
            .flatMap(field => namesOf(field))
            .filter(name => /^\d+(st|nd|rd|th)?$/.test(name));

        expect(bare).toEqual([]);
    });

    /** A section prefix can't tell two boxes of one section apart. */
    it("hears no two boxes of a section by the same name", () => {
        const repeated = sections.flatMap(section => {
            const names = section.fields.flatMap(field => namesOf(field));
            return names.filter((name, index) => names.indexOf(name) !== index).map(name => `${section.name}: ${name}`);
        });

        expect(repeated).toEqual([]);
    });
});
