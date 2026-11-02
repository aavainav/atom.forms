import { IValueListDefinition, toOptions } from "@forms/value-lists";

/** The ids of this citation's own value lists, prefixed with the form so no other form claims them. */
export const S438ValueListId = {
    county: "sc-s438:county",
    gender: "sc-s438:gender"
} as const;

/** The lists this citation registers; the generated county module stays behind a dynamic `load()`. */
export const s438ValueLists: ReadonlyArray<IValueListDefinition> = [
    {
        id: S438ValueListId.county,
        load: () => import("./generated/counties").then(module => toOptions(module.counties))
    },
    {
        // written out, as three genders have no code list to generate from
        id: S438ValueListId.gender,
        load: async () => [
            { value: "M", description: "MALE" },
            { value: "F", description: "FEMALE" },
            { value: "U", description: "UNKNOWN" }
        ]
    }
];
