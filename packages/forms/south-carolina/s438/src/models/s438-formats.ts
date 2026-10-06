import { dateMask, timeMask, IInputMask } from "@forms/core";

/** How the S438 writes a date, as its rules and the date it stamps on itself expect: mm/dd/yyyy. */
export const s438DateMask = dateMask("MM/dd/yyyy");

/** How the S438 writes an officer's SCCJA number: eight digits, 1234-5678. */
export const s438SccjaNumberMask: IInputMask = { inputMode: "numeric", pattern: "####-####" };

/** How the S438 writes a time, as its rules and the time it stamps on itself expect: military hhmm, no colon. */
export const s438TimeMask = timeMask("HHmm");
