import { IValueListDefinition, toOptions } from "@forms/value-lists";

/** The ids of this record's value lists, prefixed with the form so no other form claims them. */
export const PublicContactOrWarningValueListId = {
    county: "sc-432:county",
    gender: "sc-432:gender",
    raceEthnicity: "sc-432:race-ethnicity"
} as const;

/** The lists this record registers: SC counties, race/ethnicity codes and genders; generated modules stay behind a dynamic `load()`. */
export const publicContactOrWarningValueLists: ReadonlyArray<IValueListDefinition> = [
    {
        id: PublicContactOrWarningValueListId.county,
        load: () => import("./generated/counties").then(module => toOptions(module.counties))
    },
    {
        id: PublicContactOrWarningValueListId.raceEthnicity,
        load: () => import("./generated/race-ethnicities").then(module => toOptions(module.raceEthnicities))
    },
    {
        // written out, as three genders have no code list to generate from
        id: PublicContactOrWarningValueListId.gender,
        load: async () => [
            { value: "M", description: "MALE" },
            { value: "F", description: "FEMALE" },
            { value: "U", description: "UNKNOWN" }
        ]
    }
];
