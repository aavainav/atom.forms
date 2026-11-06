import { IOptionValue } from "../../models/field";
import { IFormIdentity } from "../../models/form";

/** Points at another report, the way a citation names the crash it was written from. */
export interface IReportReference {
    /** The form the report is on. */
    readonly identity: Required<IFormIdentity>;
    /** The report's own id, the host's key for it. */
    readonly id: string;
    /** The lasting id of the page the reference is about, such as the person a citation was written for. */
    readonly pageId?: string;
    /** The number the report is known by, such as its crash report number; for people to read, as an id is not. */
    readonly reportNumber?: string;
}

/** A person another report can be written for, as the "Report for a person" panel lists them. */
export interface IPrefillCandidate {
    /** The page's id in the form as it stands, as the navigation names it; unlike `pageId`, it changes when the report is opened again. */
    readonly formPageId: string;
    /** The lasting id of the person's page. */
    readonly pageId: string;
    /** How the panel names them, such as "Person 1: DANA WHITFIELD". */
    readonly title: string;
}

/** Finds an option in one of a form's lists from another form's coded answer: by its name first, since forms' lists don't share codes, then by its code. */
export type FindOption = (listId: string, option: IOptionValue, parentValue?: string) => Promise<IOptionValue | undefined>;

/** Finds another report's charge in one of a form's violation lists, answering with the list's own entry; none when nothing matches or it isn't clear which. */
export type FindViolation = (listId: string, violation: IReportPrefillViolation) => Promise<IReportPrefillViolation | undefined>;

/** A person as one report hands them to another. A coded answer travels as its code and its name; the rest as the report wrote it. */
export interface IReportPrefillPerson {
    readonly address?: string;
    readonly city?: string;
    readonly dateOfBirth?: string;
    readonly firstName?: string;
    readonly lastName?: string;
    readonly licenseClass?: IOptionValue;
    readonly licenseNumber?: string;
    readonly licenseState?: IOptionValue;
    readonly middleName?: string;
    readonly race?: IOptionValue;
    readonly sex?: IOptionValue;
    readonly state?: IOptionValue;
    readonly zipCode?: string;
}

/** The person's vehicle, as the report holds it, such as their unit on a crash. */
export interface IReportPrefillVehicle {
    readonly make?: IOptionValue;
    readonly model?: IOptionValue;
    readonly plate?: string;
    readonly plateState?: IOptionValue;
    readonly vin?: string;
    readonly year?: number | null;
}

/** Where and when it happened, such as a crash or a stop. */
export interface IReportPrefillIncident {
    readonly city?: string;
    readonly county?: IOptionValue;
    readonly date?: string;
    readonly latitude?: string;
    readonly location?: string;
    readonly longitude?: string;
    readonly time?: string;
}

/** A charge as one report hands it to another: the statute and description it wrote, and once looked up in the other's list, that list's fine, points and court appearance. */
export interface IReportPrefillViolation {
    readonly description?: string;
    readonly fine?: number;
    readonly points?: number;
    readonly requiresCourtAppearance?: boolean;
    readonly statute?: string;
}

/** What a report hands another written for one of its people, and which report and person it came from. */
export interface IReportPrefill {
    readonly incident: IReportPrefillIncident;
    /** The person's unit's owner, when the unit is a vehicle. */
    readonly owner?: IReportPrefillPerson;
    readonly person: IReportPrefillPerson;
    readonly source: IReportReference;
    /** The person's unit's vehicle; none for a pedestrian. */
    readonly vehicle?: IReportPrefillVehicle;
    /** The charges the report wrote against the person, in its order; none for a passenger. */
    readonly violations?: ReadonlyArray<IReportPrefillViolation>;
}
