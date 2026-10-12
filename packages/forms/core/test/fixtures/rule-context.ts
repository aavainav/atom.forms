import { fake } from "@common/testing";

import type { FieldModel, TValueType } from "../../src/models/field";
import type { FieldDefinition } from "../../src/models/field-definition";
import { IRuleContext, RuleContext } from "../../src/validation/rule-context";

type AnyFieldDefinition = FieldDefinition<FieldModel<TValueType>>;

/** A context answering every lookup with the one field given, since rules read only `getField`. */
export function fakeRuleContext(field: FieldModel<TValueType> | undefined): IRuleContext {
    return fake(RuleContext, { getField: <TField extends FieldModel<TValueType>>() => field as TField | undefined });
}

/** A context that answers each lookup from the given pairs, and undefined for any definition it was not given. */
export function fakeRuleContextFor(fields: ReadonlyArray<readonly [AnyFieldDefinition, FieldModel<TValueType>]>): IRuleContext {
    const map = new Map<AnyFieldDefinition, FieldModel<TValueType>>(fields);

    return fake(RuleContext, { getField: <TField extends FieldModel<TValueType>>(definition: FieldDefinition<TField>) => map.get(definition) as TField | undefined });
}
