import { formatIsoDate } from "@forms/core";
import { IDemoCitationData } from "@forms/demo-citation";
import { IActor, IReportEditorDataManager } from "@forms/report-editor";

/** How long after the stop the court date falls, in days. */
const daysToCourt = 42;

/** The officer writing the citation, whom its audit records and workflow history name. */
export const officer: IActor = { agency: "Demo Police Department", badgeId: "4471", id: "rivera", name: "Rivera", rank: "Sergeant" };

/** The citation the preview opens on, written on the day given: a driver stopped for speeding without a seat belt, due in court six weeks later. Its citation numbers are left to the host's `assignNumber`. */
export function createDemoCitation(today: Date): IDemoCitationData {
    const charge = { chargeLocation: "Main St at 1st Ave", chargeViolationDate: formatIsoDate(today), chargeViolationTime: "1342" };

    return {
        ...charge,
        additionalCharges: [{ ...charge, chargeDescription: "Failure to wear a seat belt", chargeFine: 25, chargeStatute: "DC 1-305" }],
        chargeDescription: "Speeding",
        chargeFine: 150,
        chargeStatute: "DC 1-101",
        courtDate: formatIsoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + daysToCourt)),
        courtName: "Demo Municipal Court",
        courtTime: "0830",
        officerBadgeNumber: "4471",
        officerName: "Sgt. Rivera",
        vehiclePlate: "ABC 123",
        vehiclePlateState: { description: "SOUTH CAROLINA", value: "SC" },
        vehicleYear: 2019,
        violatorAddress: "1 Elm St",
        violatorCity: "Columbia",
        violatorDateOfBirth: "1990-05-04",
        violatorFirstName: "Dana",
        violatorLastName: "Whitfield",
        violatorSex: { description: "FEMALE", value: "F" },
        violatorState: { description: "SOUTH CAROLINA", value: "SC" },
        violatorZipCode: "29201"
    };
}

/** A host that keeps nothing past the page: it opens the preview on a citation written today, starts a new one blank, deals its citation numbers, and takes a save without keeping it. */
export function createDemoDataManager(): IReportEditorDataManager<IDemoCitationData> {
    let dealt = 0;

    return {
        // one for each charge as the citation opens, and one for each charge added
        assignNumber: async () => {
            dealt += 1;
            return `DC-${new Date().getFullYear()}-${String(dealt).padStart(4, "0")}`;
        },
        record: {
            read: async reason => reason === "open" ? { data: createDemoCitation(new Date()) } : undefined,
            // Save is offered only to a store that writes; the preview lasts as long as its page, so there is nothing to keep
            write: async () => undefined
        }
    };
}
