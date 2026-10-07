import { timeMask } from "@forms/core";

/** How the TR-310 writes a time, as its rules and the time it stamps on itself expect: military HHmm, no colon. */
export const tr310TimeMask = timeMask("HHmm");
