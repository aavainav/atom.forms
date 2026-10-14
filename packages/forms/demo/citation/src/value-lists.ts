import { IValueListDefinition } from "@forms/value-lists";

/** The ids of this form's own value lists, prefixed with the form so no other form claims them. */
export const DemoCitationValueListId = {
    sex: "demo-citation:sex"
} as const;

/** The lists this form registers; the states, makes and models it also draws on are the national lists. */
export const demoCitationValueLists: ReadonlyArray<IValueListDefinition> = [
    {
        // written out, as three values have no code list to generate from
        id: DemoCitationValueListId.sex,
        load: async () => [
            { value: "M", description: "MALE" },
            { value: "F", description: "FEMALE" },
            { value: "U", description: "UNKNOWN" }
        ]
    }
];
