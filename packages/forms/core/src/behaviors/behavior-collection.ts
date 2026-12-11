import { FieldBehavior } from "./field-behavior";

/** Defines a collection of the behaviors a form's boxes follow. */
export interface IBehaviorCollection {
    /** Returns a collection holding the behavior given as well. */
    addBehavior(behavior: FieldBehavior): BehaviorCollection;
    /** Returns a collection holding the other collection's behaviors as well. */
    addBehaviorCollection(behaviorCollection: BehaviorCollection): BehaviorCollection;
    /** Returns the behaviors, in the order they were added. */
    getBehaviors(): Array<FieldBehavior>;
}

/** The behaviors a form's boxes follow, added and combined as a group the way rules are. */
export class BehaviorCollection implements IBehaviorCollection {
    private readonly behaviors: ReadonlyArray<FieldBehavior>;

    constructor(behaviors: ReadonlyArray<FieldBehavior> = []) {
        this.behaviors = behaviors;
    }

    public addBehavior(behavior: FieldBehavior): BehaviorCollection {
        return new BehaviorCollection([...this.behaviors, behavior]);
    }

    public addBehaviorCollection(behaviorCollection: BehaviorCollection): BehaviorCollection {
        return new BehaviorCollection([...this.behaviors, ...behaviorCollection.getBehaviors()]);
    }

    public getBehaviors(): Array<FieldBehavior> {
        return [...this.behaviors];
    }
}
