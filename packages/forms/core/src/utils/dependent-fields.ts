import { ISectionBinding } from "../controllers/form-controller";
import { FieldModel, IOptionValue, TValueType } from "../models/field";
import { FieldDefinition } from "../models/field-definition";
import { OptionFieldModel } from "../models/option-field";
import { SectionModel } from "../models/section";

/** An onChange for an option field that also clears its dependent fields, in one update. */
export function setOptionWithDependents<TSection extends SectionModel>(binding: ISectionBinding<TSection>, field: FieldDefinition<OptionFieldModel>, dependents: ReadonlyArray<FieldDefinition<FieldModel<TValueType>>>): (value: IOptionValue) => void {
    return value => binding.update({
        update: current => {
            const previous = current.get<OptionFieldModel>(field).getValue();
            const updated = current.set(field, current.get<OptionFieldModel>(field).setValue(value));

            if (value.value === previous.value) {
                return updated;
            }

            return dependents.reduce(
                (section, dependent) => section.set(dependent, section.get<FieldModel<TValueType>>(dependent).setDefaultValue()),
                updated);
        }
    });
}