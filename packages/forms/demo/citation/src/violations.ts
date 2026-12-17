import { IViolationListDefinition } from "@forms/feature-violations";

/** The ids of the violation lists this form owns, prefixed with the form so nothing else can claim them. */
export const DemoCitationViolationListId = {
    violation: "demo-citation:violation"
} as const;

/** A handful of violations written inline, enough to pick from and to search. */
export const demoCitationViolationLists: ReadonlyArray<IViolationListDefinition> = [
    {
        id: DemoCitationViolationListId.violation,
        load: async () => [
            { id: "speeding", code: "DC-101", category: "Speed", statute: "DC 1-101", description: "Speeding", fine: 150 },
            { id: "stop-sign", code: "DC-120", category: "Moving violation", statute: "DC 1-120", description: "Failure to stop at a stop sign", fine: 125 },
            { id: "red-light", code: "DC-121", category: "Moving violation", statute: "DC 1-121", description: "Running a red light", fine: 125 },
            { id: "no-insurance", code: "DC-210", category: "Insurance", statute: "DC 2-210", description: "Driving without insurance", fine: 250, requiresCourtAppearance: true },
            { id: "seat-belt", code: "DC-305", category: "Occupant safety", statute: "DC 3-305", description: "Failure to wear a seat belt", fine: 25 }
        ]
    }
];
