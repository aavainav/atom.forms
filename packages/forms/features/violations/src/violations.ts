import { IViolationListDefinition } from "./models";

/** The ids of the violation lists this package bundles, each named by its owner. */
export const ViolationListId = {
} as const;

/** The lists registered before any form module; none, since a code list belongs to the agency publishing it. */
export const standardViolationLists: ReadonlyArray<IViolationListDefinition> = [
];
