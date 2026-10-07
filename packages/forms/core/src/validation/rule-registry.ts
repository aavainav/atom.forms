import { Rule } from "./rule";

/** A rule class, as the registry holds it. */
export type RuleConstructor<T extends Rule = Rule> = new (...args: any[]) => T;

/** Registers a rule class under `name`, for lookup by `RulesController.getTypeByName`. */
export function RegisterRule(name: string) {
    return function <T extends RuleConstructor>(target: T) {
        RuleRegistry.register(name, target);
    };
}

/** Holds the rule classes by name, for a rule written down by name to be built again. */
export class RuleRegistry {
    private static readonly types = new Map<string, RuleConstructor>();

    /** Gets the rule class registered under `name`; throws when none is. */
    static get(name: string): RuleConstructor {
        const type = RuleRegistry.types.get(name);

        if (!type) {
            throw new Error(`Rule type with name '${name}' not found in the registry.`);
        }

        return type;
    }

    /** Registers a rule class under `name`; throws when a different class already holds it. */
    static register(name: string, type: RuleConstructor): void {
        const existing = RuleRegistry.types.get(name);

        // a hot reload re-registers a class of the same name; only a different name clashes
        if (existing && existing !== type && existing.name !== type.name) {
            throw new Error(`A rule type is already registered under '${name}'.`);
        }

        RuleRegistry.types.set(name, type);
    }
}
