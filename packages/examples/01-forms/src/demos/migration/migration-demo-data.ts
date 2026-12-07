import { FormStatus, IReportData } from "@forms/core";
import { IDemoCrash202610Data, IDemoCrashData } from "@forms/demo-crash";
import { IReviewComment } from "@forms/report-viewer";

export type MigrationScenario = "finished" | "inProgress" | "current";

/** A report as the host holds it: its data, where it stands, and the comments made on it. */
export interface IHeldReport {
    readonly comments: ReadonlyArray<IReviewComment>;
    readonly data: IReportData;
    readonly status: FormStatus;
}

/** What each scenario opens, and what to say of it. */
export interface IScenario {
    readonly description: string;
    readonly label: string;
    readonly report: IHeldReport;
}

const reviewer = { agency: "Central Bureaucracy", badgeId: "36", id: "bureaucrat-conrad", name: "Hermes Conrad", rank: "Grade 36 Bureaucrat" };

/** A comment the reviewer left on the first unit's vehicle. */
function onVehicle(id: string, field: string, text: string): IReviewComment {
    return { at: Date.UTC(2026, 8, 1), author: reviewer, id, isResolved: false, source: "reviewer", target: { field, level: "field", page: "unit-page", pageOrdinal: 0, section: "vehicle-section", sectionOrdinal: 0 }, text };
}

/** On Plate #, which both editions have, on Plate State, which Rev. 10/2026 dropped, and on the vehicle as a whole. */
const comments: ReadonlyArray<IReviewComment> = [
    onVehicle("on-plate", "vehicle-plate", "Check the plate against the tag."),
    onVehicle("on-plate-state", "vehicle-plate-state", "Plate state does not match the registration."),
    { at: Date.UTC(2026, 8, 1), author: reviewer, id: "on-vehicle", isResolved: false, source: "reviewer", target: { level: "section", page: "unit-page", pageOrdinal: 0, section: "vehicle-section", sectionOrdinal: 0 }, text: "Add the vehicle's colour to the narrative." }
];

/** The parts of the report both editions share. */
const shared = {
    collisionCity: "Columbia",
    collisionDate: "2026-09-01",
    collisionLocation: "Main St at 1st Ave",
    collisionTime: "0815",
    headerReportNumber: "DCR-2026-0042",
    narrativeText: "Unit 1 rolled through the stop and struck the curb.",
    officerBadgeNumber: "2999",
    officerName: "Philip J. Fry",
    persons: [{ personFirstName: "Dana", personHeaderUnitId: "migration-unit-1", personLastName: "Whitfield", personInjuryStatus: { value: "O", description: "NO APPARENT INJURY" } }]
};

/** The report as Rev. 07/2024 saved it, with the plate state it had. */
const savedOn202407: IDemoCrashData = {
    ...shared,
    units: [{ unitHeaderUnitId: "migration-unit-1", vehicleYear: 2019, vehiclePlate: "ABC 123", vehiclePlateState: { value: "SC", description: "SOUTH CAROLINA" } }]
};

/** The report as Rev. 10/2026 saved it, with a plate type in place of the state. */
const savedOn202610: IDemoCrash202610Data = {
    ...shared,
    units: [{ unitHeaderUnitId: "migration-unit-1", vehicleYear: 2019, vehiclePlate: "ABC 123", vehiclePlateType: { value: "PC", description: "PASSENGER CAR" } }]
};

/** The record stamped with the form and the edition it was saved on, as the host keeps it. */
function stamped(data: IDemoCrashData | IDemoCrash202610Data, version: string, status: FormStatus): IReportData {
    return { ...data, name: "Demo Crash Report", status, type: "crash", version };
}

/** The reports each scenario starts from; a save writes over its own. */
export function createScenarios(): Record<MigrationScenario, IScenario> {
    return {
        inProgress: {
            description: "Still a draft, so it opens on the latest edition, brought forward: Plate State is dropped, Plate Type starts empty, and the officer is told.",
            label: "In progress, saved on Rev. 07/2024",
            report: { comments, data: stamped(savedOn202407, "2024-07", "draft"), status: "draft" }
        },
        finished: {
            description: "Approved, which locks it, so it stays on the edition it was filed on, Plate State and all, and nothing is migrated.",
            label: "Approved, saved on Rev. 07/2024",
            report: { comments, data: stamped(savedOn202407, "2024-07", "approved"), status: "approved" }
        },
        current: {
            description: "Already on the latest edition, so it opens as saved, with nothing to migrate and nothing to tell.",
            label: "In progress, saved on Rev. 10/2026",
            report: { comments: comments.filter(each => each.id !== "on-plate-state"), data: stamped(savedOn202610, "2026-10", "draft"), status: "draft" }
        }
    };
}
