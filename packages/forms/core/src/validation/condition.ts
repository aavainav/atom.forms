import type { IRuleContext } from "./rule-context";

/** A condition deciding whether a rule applies, read against the rule's own context. */
export interface ICondition {
    /** The name of the condition. */
    readonly name: string;

    /** Returns whether the condition is satisfied within the given context. */
    isSatisfied(context: IRuleContext): boolean;
}

/** Represents an abstract condition that gates whether a rule applies. */
export abstract class Condition implements ICondition {
    readonly name: string;

    constructor(name: string) {
        this.name = name;
    }

    abstract isSatisfied(context: IRuleContext): boolean;
}
