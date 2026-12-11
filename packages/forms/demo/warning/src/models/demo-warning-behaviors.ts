import {
    BehaviorCollection,
    ClearFieldBehavior,
    CloseFieldBehavior,
    ComparisonOperator,
    FieldValueCondition
} from "@forms/core";

import { DemoWarningFormSchema } from "./demo-warning-schema";

/** What the warning's boxes do as other answers change. */
export function createBehaviorCollection(schema: DemoWarningFormSchema): BehaviorCollection {
    const { vehicleMake, vehicleModel } = schema.vehicleFields;
    const { reasonOther, reasonOtherSpecify } = schema.reasonFields;

    return new BehaviorCollection()
        // a model waits for its make, and a new make leaves it behind
        .addBehavior(new CloseFieldBehavior(vehicleModel, new FieldValueCondition(vehicleMake, ComparisonOperator.isNotEmpty)))
        .addBehavior(new ClearFieldBehavior(vehicleModel, vehicleMake))
        // Specify means something only once Other is ticked
        .addBehavior(new CloseFieldBehavior(reasonOtherSpecify, new FieldValueCondition(reasonOther, ComparisonOperator.equals, true)));
}
