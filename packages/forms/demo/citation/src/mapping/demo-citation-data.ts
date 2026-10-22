import { IOptionValue } from "@forms/core";

/** The charge boxes belonging to one violation, differing page to page. */
export interface IDemoCitationChargeData {
    /** "Citation #", from the charge section of a citation page: the number the host dealt the page, which every charge has its own of. */
    readonly chargeCitationNumber?: string;
    /** "Description", from the charge section of a citation page. */
    readonly chargeDescription?: string;
    /** "Fine", from the charge section of a citation page. */
    readonly chargeFine?: number | null;
    /** "Location", from the charge section of a citation page. */
    readonly chargeLocation?: string;
    /** "Statute", from the charge section of a citation page. */
    readonly chargeStatute?: string;
    /** "Date", from the charge section of a citation page. Held as `YYYY-MM-DD`. */
    readonly chargeViolationDate?: string;
    /** "Time", from the charge section of a citation page. Held as `HHmm`. */
    readonly chargeViolationTime?: string;
}

/** The demo citation's data contract: the first violation's charge flat, the rest in `additionalCharges`, and the shared boxes once. */
export interface IDemoCitationData extends IDemoCitationChargeData {
    /** The charge of each citation page beyond the first, in page order. */
    readonly additionalCharges?: ReadonlyArray<IDemoCitationChargeData>;
    /** "Court Date", from the court section of the notice page. Held as `YYYY-MM-DD`. */
    readonly courtDate?: string;
    /** "Court", from the court section of the notice page. */
    readonly courtName?: string;
    /** "Court Time", from the court section of the notice page. Held as `HHmm`. */
    readonly courtTime?: string;
    /** "Badge #", from the officer section of the citation pages. */
    readonly officerBadgeNumber?: string;
    /** "Officer", from the officer section of the citation pages. */
    readonly officerName?: string;
    /** "Make", from the vehicle section of the citation pages. */
    readonly vehicleMake?: IOptionValue;
    /** "Model", from the vehicle section of the citation pages. */
    readonly vehicleModel?: IOptionValue;
    /** "Plate #", from the vehicle section of the citation pages. */
    readonly vehiclePlate?: string;
    /** "Plate State", from the vehicle section of the citation pages. */
    readonly vehiclePlateState?: IOptionValue;
    /** "Year", from the vehicle section of the citation pages. */
    readonly vehicleYear?: number | null;
    /** "Address", from the violator section of the citation pages. */
    readonly violatorAddress?: string;
    /** "City", from the violator section of the citation pages. */
    readonly violatorCity?: string;
    /** "Date of Birth", from the violator section of the citation pages. Held as `YYYY-MM-DD`. */
    readonly violatorDateOfBirth?: string;
    /** "First Name", from the violator section of the citation pages. */
    readonly violatorFirstName?: string;
    /** "Last Name", from the violator section of the citation pages. */
    readonly violatorLastName?: string;
    /** "Sex", from the violator section of the citation pages. */
    readonly violatorSex?: IOptionValue;
    /** "State", from the violator section of the citation pages. */
    readonly violatorState?: IOptionValue;
    /** "Zip", from the violator section of the citation pages. */
    readonly violatorZipCode?: string;
}
