import { IDraggableItem, IImportablePerson, IImportableVehicle, IImportableViolation } from "@forms/core";

/** Mock draggable person, vehicle and violation records for exercising the dropzone drag-and-drop feature; each fills every field its kind carries. */
export const dropzoneDemoItems: ReadonlyArray<IDraggableItem<IImportablePerson | IImportableVehicle | IImportableViolation>> = [
    {
        id: "person-1",
        type: "person",
        // every field a person carries, the state as its code
        data: { firstName: "Maria", middleName: "Elena", lastName: "Santiago", address: "412 Meeting Street", city: "Charleston", state: "SC", zipCode: "29403" } satisfies IImportablePerson
    },
    {
        id: "person-2",
        type: "person",
        // the state named rather than coded, which the lookup turns into NC
        data: { firstName: "David", middleName: "Min", lastName: "Cho", address: "1200 Main Street", city: "Charlotte", state: "North Carolina", zipCode: "28202" } satisfies IImportablePerson
    },
    {
        id: "person-3",
        type: "person",
        // a state no list knows, which the drop clears rather than carries onto the form
        data: { firstName: "Sam", middleName: "Lee", lastName: "Rivera", address: "9 Harbor Road", city: "Port Royal", state: "Atlantis", zipCode: "29935" } satisfies IImportablePerson
    },
    {
        id: "vehicle-1",
        type: "vehicle",
        data: { make: "Honda", model: "Accord", year: 2019 } satisfies IImportableVehicle
    },
    {
        id: "vehicle-2",
        type: "vehicle",
        data: { make: "Ford", model: "F-150", year: 2022 } satisfies IImportableVehicle
    },
    {
        id: "vehicle-3",
        type: "vehicle",
        // a make no list knows, which the drop clears; the year still lands
        data: { make: "Nonesuch", model: "Roadster", year: 2020 } satisfies IImportableVehicle
    },
    {
        id: "violation-1",
        type: "violation",
        data: { code: "56-5-1520", description: "Speeding, 15 mph over posted limit", statute: "56-05-1520(G)(2)", points: 4 } satisfies IImportableViolation
    }
];
