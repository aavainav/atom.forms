import { describe, expect, it } from "vitest";
import { IOptionValue } from "@forms/core";
import { IValueListDefinition, ValueListId } from "@forms/value-lists";

import { IPublicContactOrWarningService } from "../src/services";
import { PublicContactOrWarningValueListId, publicContactOrWarningValueLists } from "../src/value-lists";
import manifest from "../data/lists.json";
import { createPublicContactOrWarningService, createValueLists } from "./fixtures/service";

/** How one of the service's option methods is called, and the list it should answer. */
interface IListAnswer {
    readonly list: string;
    readonly load: () => Promise<ReadonlyArray<IOptionValue>>;
    readonly parentValue?: string;
}

/** Loads a data file the generator reads. */
type DataFile = () => Promise<{ readonly default: ReadonlyArray<IOptionValue> }>;

/** The service's methods that load a box's options. */
type OptionMethod = Extract<keyof IPublicContactOrWarningService, `get${string}Options`>;

const valueLists = createValueLists();
const service = createPublicContactOrWarningService(valueLists);

/** The data file each generated list is built from; one for each list data/lists.json names. */
const sources: Record<string, DataFile> = {
    [PublicContactOrWarningValueListId.county]: () => import("../data/counties.json"),
    [PublicContactOrWarningValueListId.raceEthnicity]: () => import("../data/race-ethnicities.json")
};

describe("the form's own value lists", () => {
    it.each<IValueListDefinition>(publicContactOrWarningValueLists)("$id has codes, each once", async ({ id }) => {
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
        getCountyOptions: { list: PublicContactOrWarningValueListId.county, load: () => service.getCountyOptions() },
        getGenderOptions: { list: PublicContactOrWarningValueListId.gender, load: () => service.getGenderOptions() },
        getRaceOptions: { list: PublicContactOrWarningValueListId.raceEthnicity, load: () => service.getRaceOptions() },
        getStateOptions: { list: ValueListId.state, load: () => service.getStateOptions() },
        getVehicleMakeOptions: { list: ValueListId.vehicleMake, load: () => service.getVehicleMakeOptions() },
        getVehicleModelOptions: { list: ValueListId.vehicleModel, load: () => service.getVehicleModelOptions("FORD"), parentValue: "FORD" }
    } satisfies Record<OptionMethod, IListAnswer>;

    it.each<[string, IListAnswer]>(Object.entries(answers))("%s answers its own list", async (_, { list, load, parentValue }) => {
        expect(await load()).toEqual(await valueLists.getOptions(list, parentValue));
    });
});
