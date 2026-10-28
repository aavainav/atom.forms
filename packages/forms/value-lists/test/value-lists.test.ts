import { describe, expect, it } from "vitest";

import { IValueListDefinition, IValueListOption } from "../src/models";
import { standardValueLists, ValueListId } from "../src/value-lists";
import makes from "../data/vehicle-makes.json";
import models from "../data/vehicle-models.json";
import states from "../data/states.json";

/** Loads a data file the generator reads. */
type DataFile = () => Promise<{ readonly default: ReadonlyArray<IValueListOption> }>;

/** A national list's id. */
type NationalListId = (typeof ValueListId)[keyof typeof ValueListId];

/** The national lists by id, to load each in full: a child list answers nothing through the service without a parent. */
const definitions = new Map<string, IValueListDefinition>(standardValueLists.map(definition => [definition.id, definition]));

/** The data file each list is generated from; a list added to the package fails to compile until it is listed here. */
const sources = {
    [ValueListId.state]: () => import("../data/states.json"),
    [ValueListId.vehicleMake]: () => import("../data/vehicle-makes.json"),
    [ValueListId.vehicleModel]: () => import("../data/vehicle-models.json")
} satisfies Record<NationalListId, DataFile>;

/** How many of the keys given appear more than once. */
function repeats(keys: ReadonlyArray<string>): number {
    return keys.length - new Set(keys).size;
}

describe("the national value lists", () => {
    it.each<[string, DataFile]>(Object.entries(sources))("%s holds what its data file says", async (list, source) => {
        expect(await definitions.get(list)?.load()).toEqual((await source()).default);
    });

    it("uses each state code once", () => {
        expect(repeats(states.map(state => state.value))).toBe(0);
    });

    it("uses each make code once", () => {
        expect(repeats(makes.map(make => make.value))).toBe(0);
    });

    it("uses each model code once within its make", () => {
        expect(repeats(models.map(model => `${model.parentValue}/${model.value}`))).toBe(0);
    });

    it("hangs every model off a make in the make list", () => {
        const codes = new Set(makes.map(make => make.value));

        expect(models.filter(model => !codes.has(model.parentValue))).toEqual([]);
    });
});
