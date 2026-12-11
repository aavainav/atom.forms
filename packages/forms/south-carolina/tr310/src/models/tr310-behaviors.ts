import {
    BehaviorCollection,
    ClearFieldBehavior,
    CloseFieldBehavior,
    ComparisonOperator,
    FieldValueCondition
} from "@forms/core";

import { TR310FormSchema } from "./tr310-form-schema";

/** The report's code for yes on its yes/no/unknown boxes. */
const yes = "1";

/** What the report's boxes do as other answers change. */
export function createBehaviorCollection(schema: TR310FormSchema): BehaviorCollection {
    const { vehicleMake, vehicleModel } = schema.vehicleFields;
    const { workZoneRelated, workZoneCrashLocation, workZoneType, workZoneWorkerPresent, workZoneLawEnforcement } = schema.workZoneFields;
    const isWorkZone = new FieldValueCondition(workZoneRelated, ComparisonOperator.equals, yes);

    return new BehaviorCollection()
        // a model waits for its make, and a new make leaves it behind
        .addBehavior(new CloseFieldBehavior(vehicleModel, new FieldValueCondition(vehicleMake, ComparisonOperator.isNotEmpty)))
        .addBehavior(new ClearFieldBehavior(vehicleModel, vehicleMake))
        // the details mean something only in a work zone
        .addBehavior(new CloseFieldBehavior(workZoneCrashLocation, isWorkZone))
        .addBehavior(new CloseFieldBehavior(workZoneType, isWorkZone))
        .addBehavior(new CloseFieldBehavior(workZoneWorkerPresent, isWorkZone))
        .addBehavior(new CloseFieldBehavior(workZoneLawEnforcement, isWorkZone));
}
