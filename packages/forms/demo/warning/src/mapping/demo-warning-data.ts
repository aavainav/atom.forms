import { IOptionValue } from "@forms/core";

/** The demo warning's data contract: flat, one field per box. */
export interface IDemoWarningData {
    /** "Warning #", from the header section: the number the host dealt the warning. */
    readonly headerWarningNumber?: string;
    /** "Badge #", from the officer section. */
    readonly officerBadgeNumber?: string;
    /** "Issued Date", from the officer section, stamped as the warning is issued. Held as `YYYY-MM-DD`. */
    readonly officerIssuedDate?: string;
    /** "Issued Time", from the officer section, stamped as the warning is issued. Held as `HHmm`. */
    readonly officerIssuedTime?: string;
    /** "Officer", from the officer section. */
    readonly officerName?: string;
    /** "Address", from the person section. */
    readonly personAddress?: string;
    /** "City", from the person section. */
    readonly personCity?: string;
    /** "Date of Birth", from the person section. Held as `YYYY-MM-DD`. */
    readonly personDateOfBirth?: string;
    /** "First Name", from the person section. */
    readonly personFirstName?: string;
    /** "Last Name", from the person section. */
    readonly personLastName?: string;
    /** "Sex", from the person section. */
    readonly personSex?: IOptionValue;
    /** "State", from the person section. */
    readonly personState?: IOptionValue;
    /** "Zip", from the person section. */
    readonly personZipCode?: string;
    /** "Defective Equipment", from the reason section. */
    readonly reasonEquipment?: boolean;
    /** "Improper Lane Use", from the reason section. */
    readonly reasonLaneUse?: boolean;
    /** "Other (Specify)", from the reason section. */
    readonly reasonOther?: boolean;
    /** "Specify", from the reason section: what the other reason was. */
    readonly reasonOtherSpecify?: string;
    /** "Seat Belt", from the reason section. */
    readonly reasonSeatBelt?: boolean;
    /** "Speeding", from the reason section. */
    readonly reasonSpeeding?: boolean;
    /** "Date", from the stop section. Held as `YYYY-MM-DD`. */
    readonly stopDate?: string;
    /** "Location", from the stop section. */
    readonly stopLocation?: string;
    /** "Time", from the stop section. Held as `HHmm`. */
    readonly stopTime?: string;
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
}
