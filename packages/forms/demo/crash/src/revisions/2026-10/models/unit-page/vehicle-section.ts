import { FieldDefinition, NumberFieldModel, OptionFieldModel, SectionModel, StringFieldModel } from "@forms/core";

import { DemoCrashFormSchema } from "../demo-crash-schema";

/** The vehicle on Rev. 10/2026: the plate type in place of the plate state. */
export class VehicleSectionModel extends SectionModel {
    private schema: DemoCrashFormSchema = this.getSchema<DemoCrashFormSchema>();

    public readonly year: FieldDefinition<NumberFieldModel> = this.schema.vehicleFields.vehicleYear;
    public readonly make: FieldDefinition<OptionFieldModel> = this.schema.vehicleFields.vehicleMake;
    public readonly model: FieldDefinition<OptionFieldModel> = this.schema.vehicleFields.vehicleModel;
    public readonly plate: FieldDefinition<StringFieldModel> = this.schema.vehicleFields.vehiclePlate;
    public readonly plateType: FieldDefinition<OptionFieldModel> = this.schema.vehicleFields.vehiclePlateType;

    public getMake(): OptionFieldModel { return this.get<OptionFieldModel>(this.make); }
    public getModel(): OptionFieldModel { return this.get<OptionFieldModel>(this.model); }
    public getPlate(): StringFieldModel { return this.get<StringFieldModel>(this.plate); }
    public getPlateType(): OptionFieldModel { return this.get<OptionFieldModel>(this.plateType); }
    public getYear(): NumberFieldModel { return this.get<NumberFieldModel>(this.year); }
}
