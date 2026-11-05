import { IExternalContent, IOptionValue } from "@forms/core";

/** One passenger row on a person page. */
export interface IDemoCrashPassengerData {
    /** "Date of Birth". Held as `YYYY-MM-DD`. */
    readonly dateOfBirth?: string;
    /** "First Name". */
    readonly firstName?: string;
    /** "Injury". */
    readonly injuryStatus?: IOptionValue;
    /** "Last Name". */
    readonly lastName?: string;
    /** "Person #", which the form numbers; one in a record is written over. */
    readonly personNumber?: string;
    /** "Seat". */
    readonly seatingPosition?: string;
    /** "Unit #", which the form numbers; one in a record is written over. */
    readonly unitNumber?: string;
}

/** One person page. */
export interface IDemoCrashPersonData {
    /** The passengers riding with this person, a row each. */
    readonly passengers?: ReadonlyArray<IDemoCrashPassengerData>;
    /** "Address", from the person section. */
    readonly personAddress?: string;
    /** "City", from the person section. */
    readonly personCity?: string;
    /** "Date of Birth", from the person section. Held as `YYYY-MM-DD`. */
    readonly personDateOfBirth?: string;
    /** "First Name", from the person section. */
    readonly personFirstName?: string;
    /** The person page's own id, stamped once and kept across saves; a citation written for the person names it. */
    readonly personHeaderPersonId?: string;
    /** "Person #", which the form numbers; one in a record is written over. */
    readonly personHeaderPersonNumber?: string;
    /** The unit page this person is linked to, by that page's `unitHeaderUnitId`. */
    readonly personHeaderUnitId?: string;
    /** "Unit #", which the form numbers; one in a record is written over. */
    readonly personHeaderUnitNumber?: string;
    /** "Injury", from the person section. */
    readonly personInjuryStatus?: IOptionValue;
    /** "Last Name", from the person section. */
    readonly personLastName?: string;
    /** "State", from the person section. */
    readonly personState?: IOptionValue;
    /** "Zip", from the person section. */
    readonly personZipCode?: string;
}

/** One violation row on a unit page. */
export interface IDemoCrashViolationData {
    /** "Charge", as the officer wrote it. */
    readonly charge?: string;
    /** "Statute". */
    readonly statute?: string;
}

/** One unit page. */
export interface IDemoCrashUnitData {
    /** The unit page's own id, which its person's `personHeaderUnitId` holds. */
    readonly unitHeaderUnitId?: string;
    /** "Unit #", which the form numbers; one in a record is written over. */
    readonly unitHeaderUnitNumber?: string;
    /** "Make", from the vehicle section. */
    readonly vehicleMake?: IOptionValue;
    /** "Model", from the vehicle section. */
    readonly vehicleModel?: IOptionValue;
    /** "Plate #", from the vehicle section. */
    readonly vehiclePlate?: string;
    /** "Plate State", from the vehicle section. */
    readonly vehiclePlateState?: IOptionValue;
    /** "Year", from the vehicle section. */
    readonly vehicleYear?: number | null;
    /** The charges written against the unit's driver, a row each. */
    readonly violations?: ReadonlyArray<IDemoCrashViolationData>;
}

/** The collision page's values, which sit flat on the report. */
export interface IDemoCrashCollisionData {
    /** "City", from the collision section. */
    readonly collisionCity?: string;
    /** "Date", from the collision section. Held as `YYYY-MM-DD`. */
    readonly collisionDate?: string;
    /** "Location", from the collision section. */
    readonly collisionLocation?: string;
    /** "Time", from the collision section. Held as `HHmm`. */
    readonly collisionTime?: string;
    /** "Light", from the conditions section. */
    readonly conditionsLight?: IOptionValue;
    /** "Weather", from the conditions section. */
    readonly conditionsWeather?: IOptionValue;
    /** "Report #", from the header section. */
    readonly headerReportNumber?: string;
    /** "Badge #", from the officer section. */
    readonly officerBadgeNumber?: string;
    /** "Officer", from the officer section. */
    readonly officerName?: string;
}

/** The narrative page's values, which sit flat on the report. */
export interface IDemoCrashNarrativeData {
    /** The diagram a third-party editor drew, from the narrative page. */
    readonly diagramContent?: IExternalContent | null;
    /** "Narrative", from the narrative section. */
    readonly narrativeText?: string;
}

/** The demo crash report's data contract: the collision and narrative flat, and a record per person page and per unit page. */
export interface IDemoCrashData extends IDemoCrashCollisionData, IDemoCrashNarrativeData {
    /** A record per person page, in page order. */
    readonly persons?: ReadonlyArray<IDemoCrashPersonData>;
    /** A record per unit page, in page order. */
    readonly units?: ReadonlyArray<IDemoCrashUnitData>;
}
