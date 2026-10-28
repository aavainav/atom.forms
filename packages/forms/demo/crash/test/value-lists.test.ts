import { describe, expect, it } from "vitest";
import { IOptionValue } from "@forms/core";
import { IValueListDefinition, ValueListId } from "@forms/value-lists";

import { DemoCrashValueListId, demoCrashValueLists } from "../src/revisions/2026-10/value-lists";
import { IDemoCrashService } from "../src/services";
import { createDemoCrashService, createValueLists } from "./fixtures/service";

/** How one of the service's option methods is called, and the list it should answer. */
interface IListAnswer {
    readonly list: string;
    readonly load: () => Promise<ReadonlyArray<IOptionValue>>;
    readonly parentValue?: string;
}

/** The service's methods that load a box's options. */
type OptionMethod = Extract<keyof IDemoCrashService, `get${string}Options`>;

const valueLists = createValueLists();
const service = createDemoCrashService(valueLists);

describe("the report's own value lists", () => {
    it.each<IValueListDefinition>(demoCrashValueLists)("$id has codes, each once", async ({ id }) => {
        const codes = (await valueLists.getOptions(id)).map(option => option.value);

        expect(codes.length).toBeGreaterThan(0);
        expect(new Set(codes).size).toBe(codes.length);
    });
});

describe("the service's option methods", () => {
    /** Each option method and the list it answers; a method added to the service fails to compile until it is listed here. */
    const answers = {
        getInjuryStatusOptions: { list: DemoCrashValueListId.injuryStatus, load: () => service.getInjuryStatusOptions() },
        getLightConditionOptions: { list: DemoCrashValueListId.lightCondition, load: () => service.getLightConditionOptions() },
        getStateOptions: { list: ValueListId.state, load: () => service.getStateOptions() },
        getVehicleMakeOptions: { list: ValueListId.vehicleMake, load: () => service.getVehicleMakeOptions() },
        getVehicleModelOptions: { list: ValueListId.vehicleModel, load: () => service.getVehicleModelOptions("FORD"), parentValue: "FORD" },
        getWeatherConditionOptions: { list: DemoCrashValueListId.weatherCondition, load: () => service.getWeatherConditionOptions() }
    } satisfies Record<OptionMethod, IListAnswer>;

    it.each<[string, IListAnswer]>(Object.entries(answers))("%s answers its own list", async (_, { list, load, parentValue }) => {
        expect(await load()).toEqual(await valueLists.getOptions(list, parentValue));
    });
});
