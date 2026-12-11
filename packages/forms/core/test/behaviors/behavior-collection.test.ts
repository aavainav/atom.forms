import { describe, expect, it } from "vitest";

import { BehaviorCollection } from "../../src/behaviors/behavior-collection";
import { ClearFieldBehavior } from "../../src/behaviors/clear-field-behavior";
import { chargeFields } from "../fixtures/citation-form";

const first = new ClearFieldBehavior(chargeFields.offenseCode, chargeFields.fineAmount);
const second = new ClearFieldBehavior(chargeFields.offenseDescription, chargeFields.offenseCode);

describe("BehaviorCollection", () => {
    it("starts empty", () => {
        expect(new BehaviorCollection().getBehaviors()).toEqual([]);
    });

    it("adds a behavior to a new collection, leaving the first as it was", () => {
        const empty = new BehaviorCollection();
        const added = empty.addBehavior(first);

        expect(added.getBehaviors()).toEqual([first]);
        expect(empty.getBehaviors()).toEqual([]);
    });

    it("combines another collection's behaviors after its own, in order", () => {
        const combined = new BehaviorCollection([first]).addBehaviorCollection(new BehaviorCollection([second]));

        expect(combined.getBehaviors()).toEqual([first, second]);
    });

    it("hands back a copy of its behaviors", () => {
        const collection = new BehaviorCollection([first]);

        collection.getBehaviors().push(second);

        expect(collection.getBehaviors()).toEqual([first]);
    });
});
