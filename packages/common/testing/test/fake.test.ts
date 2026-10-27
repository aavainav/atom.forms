import { describe, expect, it } from "vitest";

import { fake } from "../src/fake";

/** A small class with a field the constructor sets and a method that reads it, as a model has. */
class Counter {
    readonly count: number;
    readonly name: string = "counter";

    constructor(count: number) {
        this.count = count;
    }

    describe(): string {
        return `${this.name} at ${this.count}`;
    }
}

describe("fake", () => {
    it("is an instance of the class, without running its constructor", () => {
        const counter = fake<Counter>(Counter);

        expect(counter).toBeInstanceOf(Counter);
        expect(counter.count).toBeUndefined();
    });

    it("sets the members it is given", () => {
        expect(fake<Counter>(Counter, { count: 3 }).count).toBe(3);
    });

    /** What makes a fake outlast the class gaining members: it inherits them rather than lacking them. */
    it("has every method the class has, reading the members it was given", () => {
        expect(fake<Counter>(Counter, { count: 3, name: "fake" }).describe()).toBe("fake at 3");
    });

    it("lets a member replace a method", () => {
        expect(fake<Counter>(Counter, { describe: () => "replaced" }).describe()).toBe("replaced");
    });
});
