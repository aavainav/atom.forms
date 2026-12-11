import {
    BehaviorCollection,
    ClearFieldBehavior,
    CloseFieldBehavior,
    ComparisonOperator,
    FieldValueCondition
} from "@forms/core";

import { IDemoCrashFormSchema } from "./demo-crash-schema";

/** What the behaviors read from a schema, which every edition of the report carries. */
export interface IDemoCrashBehaviorSchema {
    /** The vehicle's make and model. */
    readonly vehicleFields: Pick<IDemoCrashFormSchema["vehicleFields"], "vehicleMake" | "vehicleModel">;
}

/** What the report's boxes do as other answers change. */
export function createBehaviorCollection(schema: IDemoCrashBehaviorSchema): BehaviorCollection {
    const { vehicleMake, vehicleModel } = schema.vehicleFields;

    return new BehaviorCollection()
        // a model waits for its make, and a new make leaves it behind
        .addBehavior(new CloseFieldBehavior(vehicleModel, new FieldValueCondition(vehicleMake, ComparisonOperator.isNotEmpty)))
        .addBehavior(new ClearFieldBehavior(vehicleModel, vehicleMake));
}
