import {
    BehaviorCollection,
    ClearFieldBehavior,
    CloseFieldBehavior,
    ComparisonOperator,
    FieldValueCondition
} from "@forms/core";

import { PublicContactOrWarningFormSchema } from "./public-contact-or-warning-form-schema";

/** What the 432's boxes do as other answers change. */
export function createBehaviorCollection(schema: PublicContactOrWarningFormSchema): BehaviorCollection {
    const { vehicleMake, vehicleModel } = schema.vehicleFields;
    const { natureOther, natureOtherSpecify } = schema.natureOfContactFields;
    const { primaryReasonOther, primaryReasonOtherSpecify } = schema.primaryReasonFields;
    const {
        searchesBasisOther, searchesBasisOtherSpecify,
        searchesConsentGiven, searchesConsentGivenNo, searchesConsentGivenYes,
        searchesConsentSearchRequested, searchesConsentSearchRequestedNo, searchesConsentSearchRequestedYes
    } = schema.searchesFields;

    const isRequested = new FieldValueCondition(searchesConsentSearchRequested, ComparisonOperator.equals, true);
    const isGiven = new FieldValueCondition(searchesConsentGiven, ComparisonOperator.equals, true);

    return new BehaviorCollection()
        // a model waits for its make, and a new make leaves it behind
        .addBehavior(new CloseFieldBehavior(vehicleModel, new FieldValueCondition(vehicleMake, ComparisonOperator.isNotEmpty)))
        .addBehavior(new ClearFieldBehavior(vehicleModel, vehicleMake))
        // a Specify box means something only once its Other is ticked
        .addBehavior(new CloseFieldBehavior(natureOtherSpecify, new FieldValueCondition(natureOther, ComparisonOperator.equals, true)))
        .addBehavior(new CloseFieldBehavior(primaryReasonOtherSpecify, new FieldValueCondition(primaryReasonOther, ComparisonOperator.equals, true)))
        .addBehavior(new CloseFieldBehavior(searchesBasisOtherSpecify, new FieldValueCondition(searchesBasisOther, ComparisonOperator.equals, true)))
        // a Yes/No pair means something only while its box is ticked, and empties as it's unticked
        .addBehavior(new CloseFieldBehavior(searchesConsentSearchRequestedYes, isRequested, { clearsWhenClosed: true }))
        .addBehavior(new CloseFieldBehavior(searchesConsentSearchRequestedNo, isRequested, { clearsWhenClosed: true }))
        .addBehavior(new CloseFieldBehavior(searchesConsentGivenYes, isGiven, { clearsWhenClosed: true }))
        .addBehavior(new CloseFieldBehavior(searchesConsentGivenNo, isGiven, { clearsWhenClosed: true }));
}
