import { describe, expect, it } from "vitest";
import { IOptionValue } from "@forms/core";
import { IValueListDefinition, ValueListId } from "@forms/value-lists";

import { IS438CitationService } from "../src/services";
import { S438ValueListId, s438ValueLists } from "../src/value-lists";
import manifest from "../data/value-lists/lists.json";
import { createS438CitationService, createValueLists } from "./fixtures/service";

/** How one of the service's option methods is called, and the list it should answer. */
interface IListAnswer {
    readonly list: string;
    readonly load: () => Promise<ReadonlyArray<IOptionValue>>;
}

/** Loads a data file the generator reads. */
type DataFile = () => Promise<{ readonly default: ReadonlyArray<IOptionValue> }>;

/** The service's methods that load a box's options. */
type OptionMethod = Extract<keyof IS438CitationService, `get${string}Options`>;

const valueLists = createValueLists();
const service = createS438CitationService(valueLists);

/** The data file each generated list is built from; one for each list data/value-lists/lists.json names. */
const sources: Record<string, DataFile> = {
    [S438ValueListId.county]: () => import("../data/value-lists/counties.json")
};

describe("the citation's own value lists", () => {
    it.each<IValueListDefinition>(s438ValueLists)("$id has codes, each once", async ({ id }) => {
        const codes = (await valueLists.getOptions(id)).map(option => option.value);

        expect(codes.length).toBeGreaterThan(0);
        expect(new Set(codes).size).toBe(codes.length);
    });

    it("names a data file for every list the generator builds", () => {
        expect(Object.keys(sources)).toHaveLength(manifest.length);
    });

    it.each<[string, DataFile]>(Object.entries(sources))("%s holds what its data file says", async (list, source) => {
        expect(await valueLists.getOptions(list)).toEqual((await source()).default);
    });
});

describe("the service's option methods", () => {
    /** Each option method and the list it answers; a method added to the service fails to compile until it is listed here. */
    const answers = {
        getCountyOptions: { list: S438ValueListId.county, load: () => service.getCountyOptions() },
        getGenderOptions: { list: S438ValueListId.gender, load: () => service.getGenderOptions() },
        getStateOptions: { list: ValueListId.state, load: () => service.getStateOptions() },
        getVehicleMakeOptions: { list: ValueListId.vehicleMake, load: () => service.getVehicleMakeOptions() }
    } satisfies Record<OptionMethod, IListAnswer>;

    it.each<[string, IListAnswer]>(Object.entries(answers))("%s answers its own list", async (_, { list, load }) => {
        expect(await load()).toEqual(await valueLists.getOptions(list));
    });
});
