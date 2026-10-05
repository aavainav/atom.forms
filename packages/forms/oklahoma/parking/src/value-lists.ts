import { IValueListDefinition, toOptions } from "@forms/value-lists";

/** The ids of this form's value lists, prefixed with the form so no other form claims them. */
export const OKParkingValueListId = {
    county: "ok-parking:county"
} as const;

/** The lists this form registers, only its counties; the generated module stays behind a dynamic `load()`. */
export const okParkingValueLists: ReadonlyArray<IValueListDefinition> = [
    {
        id: OKParkingValueListId.county,
        load: () => import("./generated/counties").then(module => toOptions(module.counties))
    }
];
