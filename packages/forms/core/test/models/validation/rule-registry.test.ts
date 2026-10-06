import { describe, expect, it } from "vitest";

import { RuleRegistry } from "../../../src/models/validation/rule-registry";
import { AlphanumericFieldRule } from "../../../src/models/validation/rules/alphanumeric-field-rule";
import { PatternFieldRule } from "../../../src/models/validation/rules/pattern-field-rule";
import { RequiredFieldRule } from "../../../src/models/validation/rules/required-field-rule";

describe("RuleRegistry", () => {
    /** The decorator references its own class, legal only under legacy decorators; otherwise this file fails to import. */
    it("holds a rule class under its written-out name once its module is imported", () => {
        expect(RuleRegistry.get("required-field-rule")).toBe(RequiredFieldRule);
        expect(RuleRegistry.get("pattern-field-rule")).toBe(PatternFieldRule);
    });

    it("holds a derived rule under its own name, apart from the rule it derives from", () => {
        expect(RuleRegistry.get("alphanumeric-field-rule")).toBe(AlphanumericFieldRule);
    });

    it("throws for a name never registered", () => {
        expect(() => RuleRegistry.get("NoSuchRule")).toThrowError(/not found in the registry/);
    });

    it("takes a class of the same name registered again, as a hot reload does", () => {
        /** A rule class as its module makes it: a new class, of the same name, each time the module is evaluated. */
        const evaluate = () => class Reloaded extends RequiredFieldRule { };
        const reloaded = evaluate();

        RuleRegistry.register("test-reloaded", evaluate());
        RuleRegistry.register("test-reloaded", reloaded);

        expect(RuleRegistry.get("test-reloaded")).toBe(reloaded);
    });

    it("throws when a different class claims a name already taken", () => {
        RuleRegistry.register("test-taken", RequiredFieldRule);

        expect(() => RuleRegistry.register("test-taken", PatternFieldRule)).toThrowError("A rule type is already registered under 'test-taken'.");
        expect(RuleRegistry.get("test-taken")).toBe(RequiredFieldRule);
    });
});
