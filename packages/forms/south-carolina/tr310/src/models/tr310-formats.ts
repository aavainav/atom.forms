import { dateMask, timeMask, IInputMask } from "@forms/core";

/** How the TR-310's header writes the dates it records: MM/dd/yyyy, as an officer writes one. */
export const tr310DateMask = dateMask("MM/dd/yyyy");

/** How the TR-310 writes a latitude: South Carolina's two degrees, then 5 to 7 decimals, the point written in. */
export const tr310LatitudeMask: IInputMask = { inputMode: "numeric", isLengthRange: true, minSlots: 7, pattern: "##.#######" };

/** How the TR-310 writes a longitude: west of Greenwich, so always negative, then South Carolina's two degrees and 5 to 7 decimals, the sign and point written in. */
export const tr310LongitudeMask: IInputMask = { inputMode: "numeric", isLengthRange: true, minSlots: 7, pattern: "-##.#######" };

/** How the TR-310 writes a time, as its rules and the time it stamps on itself expect: military HHmm, no colon. */
export const tr310TimeMask = timeMask("HHmm");
