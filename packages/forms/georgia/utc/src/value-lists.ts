import { IValueListDefinition } from "@forms/value-lists";

/** The ids of this form's value lists, prefixed with the form so no other form claims them. */
export const GAUTCValueListId = {
    county: "ga-utc:county",
    sex: "ga-utc:sex"
} as const;

/** The lists this form registers, written out as neither has a published code set. */
export const gaUtcValueLists: ReadonlyArray<IValueListDefinition> = [
    {
        // only the three counties the citation prints
        id: GAUTCValueListId.county,
        load: async () => [
            { value: "FULTON", description: "FULTON" },
            { value: "DEKALB", description: "DEKALB" },
            { value: "CLAYTON", description: "CLAYTON" }
        ]
    },
    {
        // the sex half of the printed race/sex box
        id: GAUTCValueListId.sex,
        load: async () => [
            { value: "M", description: "MALE" },
            { value: "F", description: "FEMALE" },
            { value: "U", description: "UNKNOWN" }
        ]
    }
];
