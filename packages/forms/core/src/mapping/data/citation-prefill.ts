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

/** A person a citation can be written for, as the "Create citation" panel lists them. */
export interface ICitationCandidate {
    /** The page's id in the form as it stands, as the navigation names it; unlike `pageId`, it changes when the report is opened again. */
    readonly formPageId: string;
    /** The lasting id of the person's page. */
    readonly pageId: string;
    /** How the panel names them, such as "Person 1: DANA WHITFIELD". */
    readonly title: string;
}

/** Finds an option in one of a form's lists from another form's coded answer: by its name first, since forms' lists don't share codes, then by its code. */
export type FindOption = (listId: string, option: IOptionValue, parentValue?: string) => Promise<IOptionValue | undefined>;

/** A person as a crash hands them to a citation. A coded answer travels as its code and its name; the rest as the crash wrote it. */
export interface ICitationPrefillPerson {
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

/** The person's vehicle, as their unit on the crash holds it. */
export interface ICitationPrefillVehicle {
    readonly make?: IOptionValue;
    readonly model?: IOptionValue;
    readonly plate?: string;
    readonly plateState?: IOptionValue;
    readonly vin?: string;
    readonly year?: number | null;
}

/** Where and when the crash happened. */
export interface ICitationPrefillIncident {
    readonly city?: string;
    readonly county?: IOptionValue;
    readonly date?: string;
    readonly latitude?: string;
    readonly location?: string;
    readonly longitude?: string;
    readonly time?: string;
}

/** What a crash hands a citation written for one of its people, and which crash and person it came from. */
export interface ICitationPrefill {
    readonly incident: ICitationPrefillIncident;
    /** The person's unit's owner, when the unit is a vehicle. */
    readonly owner?: ICitationPrefillPerson;
    readonly person: ICitationPrefillPerson;
    readonly source: IReportReference;
    /** The person's unit's vehicle; none for a pedestrian. */
    readonly vehicle?: ICitationPrefillVehicle;
}
