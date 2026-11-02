import { IValueListDefinition, toOptions } from "@forms/value-lists";

/** The ids of this citation's own value lists, prefixed with the form so no other form claims them. */
export const S438ValueListId = {
    county: "sc-s438:county",
    eyeColor: "sc-s438:eye-color",
    gender: "sc-s438:gender",
    hairColor: "sc-s438:hair-color",
    licenseClass: "sc-s438:license-class",
    race: "sc-s438:race"
} as const;

/** The lists this citation registers; the generated modules stay behind a dynamic `load()`. */
export const s438ValueLists: ReadonlyArray<IValueListDefinition> = [
    {
        id: S438ValueListId.county,
        load: () => import("./generated/counties").then(module => toOptions(module.counties))
    },
    {
        id: S438ValueListId.eyeColor,
        load: () => import("./generated/eye-colors").then(module => toOptions(module.eyeColors))
    },
    {
        // written out, as three genders have no code list to generate from
        id: S438ValueListId.gender,
        load: async () => [
            { value: "M", description: "MALE" },
            { value: "F", description: "FEMALE" },
            { value: "U", description: "UNKNOWN" }
        ]
    },
    {
        id: S438ValueListId.hairColor,
        load: () => import("./generated/hair-colors").then(module => toOptions(module.hairColors))
    },
    {
        id: S438ValueListId.licenseClass,
        load: () => import("./generated/license-classes").then(module => toOptions(module.licenseClasses))
    },
    {
        id: S438ValueListId.race,
        load: () => import("./generated/race-ethnicities").then(module => toOptions(module.raceEthnicities))
    }
];
