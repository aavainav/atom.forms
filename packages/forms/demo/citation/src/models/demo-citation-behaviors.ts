import {
    BehaviorCollection,
    ClearFieldBehavior,
    CloseFieldBehavior,
    ComparisonOperator,
    FieldValueCondition
} from "@forms/core";

import { DemoCitationFormSchema } from "./demo-citation-schema";

/** What the citation's boxes do as other answers change. */
export function createBehaviorCollection(schema: DemoCitationFormSchema): BehaviorCollection {
    const { vehicleMake, vehicleModel } = schema.vehicleFields;

    return new BehaviorCollection()
        // a model waits for its make, and a new make leaves it behind
        .addBehavior(new CloseFieldBehavior(vehicleModel, new FieldValueCondition(vehicleMake, ComparisonOperator.isNotEmpty)))
        .addBehavior(new ClearFieldBehavior(vehicleModel, vehicleMake));
}
