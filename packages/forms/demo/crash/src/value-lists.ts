import { IValueListDefinition } from "@forms/value-lists";

/** The ids of this form's own value lists, prefixed with the form so no other form claims them. */
export const DemoCrashValueListId = {
    injuryStatus: "demo-crash:injury-status",
    lightCondition: "demo-crash:light-condition",
    weatherCondition: "demo-crash:weather-condition"
} as const;

/** The lists this form registers, written out since each is a handful of codes; states, makes and models are the national lists. */
export const demoCrashValueLists: ReadonlyArray<IValueListDefinition> = [
    {
        id: DemoCrashValueListId.injuryStatus,
        load: async () => [
            { value: "O", description: "NO APPARENT INJURY" },
            { value: "C", description: "POSSIBLE INJURY" },
            { value: "B", description: "SUSPECTED MINOR INJURY" },
            { value: "A", description: "SUSPECTED SERIOUS INJURY" },
            { value: "K", description: "FATAL" }
        ]
    },
    {
        id: DemoCrashValueListId.lightCondition,
        load: async () => [
            { value: "1", description: "DAYLIGHT" },
            { value: "2", description: "DAWN" },
            { value: "3", description: "DUSK" },
            { value: "4", description: "DARK - LIGHTED" },
            { value: "5", description: "DARK - NOT LIGHTED" }
        ]
    },
    {
        id: DemoCrashValueListId.weatherCondition,
        load: async () => [
            { value: "1", description: "CLEAR" },
            { value: "2", description: "CLOUDY" },
            { value: "3", description: "RAIN" },
            { value: "4", description: "SNOW" },
            { value: "5", description: "FOG" }
        ]
    }
];
