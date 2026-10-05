import type { FieldModel, TValueType } from "../../src/models/field";
import type { FieldDefinition } from "../../src/models/field-definition";
import type { IRuleContext } from "../../src/models/validation/rule-context";

type AnyFieldDefinition = FieldDefinition<FieldModel<TValueType>>;

/** A context answering every lookup with the one field given, since rules read only `getField`. */
export function stubRuleContext(field: FieldModel<TValueType> | undefined): IRuleContext {
    return { getField: () => field } as unknown as IRuleContext;
}

/** A context that answers each lookup from the given pairs, and undefined for any definition it was not given. */
export function stubRuleContextFor(fields: ReadonlyArray<readonly [AnyFieldDefinition, FieldModel<TValueType>]>): IRuleContext {
    const map = new Map<AnyFieldDefinition, FieldModel<TValueType>>(fields);

    return { getField: (definition: AnyFieldDefinition) => map.get(definition) } as IRuleContext;
}
