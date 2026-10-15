import { IValueListDefinition } from "@forms/value-lists";

import { DemoCrashValueListId as BaseValueListId, demoCrashValueLists as baseValueLists } from "../../value-lists";

/** The ids of Rev. 10/2026's own lists: the base's, and the plate type. */
export const DemoCrashValueListId = { ...BaseValueListId, plateType: "demo-crash:plate-type" } as const;

/** Every list of its own Rev. 10/2026 draws on; registering one already registered just replaces it. */
export const demoCrashValueLists: ReadonlyArray<IValueListDefinition> = [
    ...baseValueLists,
    {
        id: DemoCrashValueListId.plateType,
        load: async () => [
            { value: "PC", description: "PASSENGER CAR" },
            { value: "TK", description: "TRUCK" },
            { value: "MC", description: "MOTORCYCLE" },
            { value: "TL", description: "TRAILER" }
        ]
    }
];
