/** How a box takes what is typed: the shape it fills and what each slot accepts. Only the shape is checked; whether it is a real date or time is the rules'. */
export interface IInputMask {
    /** The keypad a touch screen offers the box. */
    readonly inputMode: "numeric" | "text";
    /** Whether the box takes any length in the range from `minSlots` to the whole shape, as a coordinate takes 5 to 7 decimals; otherwise only those two lengths finish it, as a ZIP is 5 digits or 9. */
    readonly isLengthRange?: boolean;
    /** A shorter number of slots that also counts as finished, for a shape with an optional tail such as a ZIP+4. */
    readonly minSlots?: number;
    /** The shape, slot by slot: `#` a digit, `A` a letter, `*` either; anything else is written in for the user. */
    readonly pattern: string;
    /** Whether letters are made capitals as they are typed. */
    readonly uppercase?: boolean;
}

/** The ways a phone number is shown and typed. */
export type PhoneFormat = "(###) ###-####" | "###-###-####" | "##########";
/** The ways a date is shown and typed. */
export type DateFormat = "MM/dd/yyyy" | "yyyy-MM-dd";
/** The ways a time is shown and typed. */
export type TimeFormat = "HHmm" | "HH:mm";

const datePatterns: Readonly<Record<DateFormat, string>> = { "MM/dd/yyyy": "##/##/####", "yyyy-MM-dd": "####-##-##" };
const timePatterns: Readonly<Record<TimeFormat, string>> = { "HHmm": "####", "HH:mm": "##:##" };

/** A height in feet and inches, 5'9" or 5'09": the inches take one digit or two. */
export const heightMask: IInputMask = { inputMode: "numeric", minSlots: 2, pattern: "#'##\"" };

/** A ZIP code: five digits, or five and the four of a ZIP+4. */
export const zipCodeMask: IInputMask = { inputMode: "numeric", minSlots: 5, pattern: "#####-####" };

/** A date written in a text box, in the format the field's form writes it. */
export function dateMask(format: DateFormat): IInputMask {
    return { inputMode: "numeric", pattern: datePatterns[format] };
}

/** A phone number, in the format the field's form writes it. */
export function phoneMask(format: PhoneFormat): IInputMask {
    return { inputMode: "numeric", pattern: format };
}

/** A time written in a text box, with or without the colon, as the field's form writes it. */
export function timeMask(format: TimeFormat): IInputMask {
    return { inputMode: "numeric", pattern: timePatterns[format] };
}
