import { BooleanFieldModel, FieldDefinition, SectionModel } from "@forms/core";

/** Returns the section with `selected` checked and the rest of `group` cleared, in one update. */
export function selectExclusive<TSection extends SectionModel>(
    section: TSection,
    group: ReadonlyArray<FieldDefinition<BooleanFieldModel>>,
    selected: FieldDefinition<BooleanFieldModel>): TSection {
    return group.reduce(
        (current, definition) => current.set(definition, current.get<BooleanFieldModel>(definition).setValue(definition === selected)),
        section);
}
