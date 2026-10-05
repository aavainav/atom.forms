import { IValueListDefinition, toOptions } from "@forms/value-lists";

/** The ids of this form's value lists, prefixed with the form so no other form claims them. */
export const OKTrafficValueListId = {
    county: "ok-traffic:county",
    sex: "ok-traffic:sex",
    yesNo: "ok-traffic:yes-no"
} as const;

/** The lists this form registers: its counties and two small answer sets; generated modules stay behind a dynamic `load()`. */
export const okTrafficValueLists: ReadonlyArray<IValueListDefinition> = [
    {
        id: OKTrafficValueListId.county,
        load: () => import("./generated/counties").then(module => toOptions(module.counties))
    },
    {
        // written out, as three values have no code list to generate from
        id: OKTrafficValueListId.sex,
        load: async () => [
            { value: "M", description: "MALE" },
            { value: "F", description: "FEMALE" },
            { value: "U", description: "UNKNOWN" }
        ]
    },
    {
        // the answer every Y/N box on the form takes; the codes are the letters the form prints in the box
        id: OKTrafficValueListId.yesNo,
        load: async () => [
            { value: "Y", description: "YES" },
            { value: "N", description: "NO" }
        ]
    }
];
