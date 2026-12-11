import { AnyFieldDefinition } from "../models/field-definition";
import { IRuleContext } from "./rule-context";

/** A condition deciding whether a rule applies, read against the rule's own context. */
export interface ICondition {
    /** The name of the condition. */
    readonly name: string;

    /** Returns the fields the condition reads, so whatever follows it knows when it may have changed. */
    getFields(): ReadonlyArray<AnyFieldDefinition>;
    /** Returns whether the condition is satisfied within the given context. */
    isSatisfied(context: IRuleContext): boolean;
}

/** Represents an abstract condition that gates whether a rule applies. */
export abstract class Condition implements ICondition {
    readonly name: string;

    constructor(name: string) {
        this.name = name;
    }

    abstract getFields(): ReadonlyArray<AnyFieldDefinition>;
    abstract isSatisfied(context: IRuleContext): boolean;
}
