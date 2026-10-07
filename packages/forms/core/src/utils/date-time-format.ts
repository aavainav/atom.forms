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

/** Parses a date box's `YYYY-MM-DD` or `MM/DD/YYYY` at UTC midnight; nothing for any other text, or a date that does not exist. */
export function parseFormDate(value: string): Date | undefined {
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    const us = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
    const parts = iso ? { year: iso[1], month: iso[2], day: iso[3] } : us ? { year: us[3], month: us[1], day: us[2] } : undefined;

    if (!parts) {
        return undefined;
    }

    const year = Number(parts.year);
    const month = Number(parts.month);
    const day = Number(parts.day);

    const date = new Date(Date.UTC(year, month - 1, day));
    const isRealDate = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;

    return isRealDate ? date : undefined;
}
