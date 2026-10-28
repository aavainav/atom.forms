import { describe, expect, it } from "vitest";
import { IOptionValue } from "@forms/core";
import { IValueListDefinition, ValueListId } from "@forms/value-lists";

import { IDemoCitationService } from "../src/services";
import { DemoCitationValueListId, demoCitationValueLists } from "../src/value-lists";
import { createDemoCitationService, createValueLists } from "./fixtures/service";

/** How one of the service's option methods is called, and the list it should answer. */
interface IListAnswer {
    readonly list: string;
    readonly load: () => Promise<ReadonlyArray<IOptionValue>>;
    readonly parentValue?: string;
}

/** The service's methods that load a box's options. */
type OptionMethod = Extract<keyof IDemoCitationService, `get${string}Options`>;

const valueLists = createValueLists();
const service = createDemoCitationService(valueLists);

describe("the form's own value lists", () => {
    it.each<IValueListDefinition>(demoCitationValueLists)("$id has codes, each once", async ({ id }) => {
        const codes = (await valueLists.getOptions(id)).map(option => option.value);

        expect(codes.length).toBeGreaterThan(0);
        expect(new Set(codes).size).toBe(codes.length);
    });
});

describe("the service's option methods", () => {
    /** Each option method and the list it answers; a method added to the service fails to compile until it is listed here. */
    const answers = {
        getSexOptions: { list: DemoCitationValueListId.sex, load: () => service.getSexOptions() },
        getStateOptions: { list: ValueListId.state, load: () => service.getStateOptions() },
        getVehicleMakeOptions: { list: ValueListId.vehicleMake, load: () => service.getVehicleMakeOptions() },
        getVehicleModelOptions: { list: ValueListId.vehicleModel, load: () => service.getVehicleModelOptions("FORD"), parentValue: "FORD" }
    } satisfies Record<OptionMethod, IListAnswer>;

    it.each<[string, IListAnswer]>(Object.entries(answers))("%s answers its own list", async (_, { list, load, parentValue }) => {
        expect(await load()).toEqual(await valueLists.getOptions(list, parentValue));
    });
});
