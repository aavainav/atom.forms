import { ISection, FieldDefinition, FormModel, OptionFieldModel, SectionModel } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";

export interface IConditionsSection extends ISection {
}

export interface IConditionsSectionModel extends IConditionsSection {
}

/** The light and weather at the time of the collision. */
export class ConditionsSectionModel extends SectionModel implements IConditionsSectionModel {
    private schema: DemoCrashFormSchema = FormModel.getSchema<DemoCrashFormSchema>(ConditionsSectionModel);

    public readonly light: FieldDefinition<OptionFieldModel> = this.schema.conditionsFields.conditionsLight;
    public readonly weather: FieldDefinition<OptionFieldModel> = this.schema.conditionsFields.conditionsWeather;

    public getLight(): OptionFieldModel { return this.get<OptionFieldModel>(this.light); }
    public getWeather(): OptionFieldModel { return this.get<OptionFieldModel>(this.weather); }
}
