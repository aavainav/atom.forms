import { IValueListDefinition, toOptions } from "./models";

/** The ids of this package's national value lists; an owned list carries its owner as a prefix. */
export const ValueListId = {
    state: "state",
    vehicleMake: "vehicle-make",
    vehicleModel: "vehicle-model"
} as const;

/** The lists this package registers; every generated module is reached only through a dynamic `load()` to keep it split. */
export const standardValueLists: ReadonlyArray<IValueListDefinition> = [
    {
        id: ValueListId.state,
        load: () => import("./generated/states").then(module => toOptions(module.states))
    },
    {
        id: ValueListId.vehicleMake,
        load: () => import("./generated/vehicle-makes").then(module => toOptions(module.vehicleMakes))
    },
    {
        // models hang off makes, so a model select reloads when the make changes
        id: ValueListId.vehicleModel,
        parentId: ValueListId.vehicleMake,
        load: () => import("./generated/vehicle-models").then(module => toOptions(module.vehicleModels))
    }
];
