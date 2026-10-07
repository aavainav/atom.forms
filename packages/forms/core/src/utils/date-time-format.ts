/** Matches a time in military `HHmm`, 0000 to 2359: what `formatMilitaryTime` writes. */
export const militaryTimePattern = /^([01]\d|2[0-3])[0-5]\d$/;

/** Pads a date or time part to two digits. */
function pad(part: number): string {
    return String(part).padStart(2, "0");
}

/** Formats a date as `YYYY-MM-DD`, one of the two orders `DateRangeFieldRule` parses. */
export function formatIsoDate(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Formats a time as military `HHmm`, the form a printed time box carries. */
export function formatMilitaryTime(date: Date): string {
    return `${pad(date.getHours())}${pad(date.getMinutes())}`;
}

/** Formats a date as `MM/DD/YYYY`, the other order `DateRangeFieldRule` parses. */
export function formatUsDate(date: Date): string {
    return `${pad(date.getMonth() + 1)}/${pad(date.getDate())}/${date.getFullYear()}`;
}
