import { IInputFormatter } from "./field-input";
import { IInputMask } from "./input-mask";

/** The characters that are slots; anything else in a shape is written in. */
const slots = "#A*";

/** Whether a typed character fits a slot. */
function fits(slot: string, character: string): boolean {
    switch (slot) {
        case "#":
            return /\d/.test(character);
        case "A":
            return /[A-Za-z]/.test(character);
        default:
            return /[A-Za-z\d]/.test(character);
    }
}

/** Turns a mask into the input's formatter: it refuses what does not fit, writes the shape's punctuation in, and on blur leaves an unfinished value for the rules. */
export function createMaskFormatter({ isLengthRange, minSlots, pattern, uppercase }: IInputMask): IInputFormatter {
    const slotCount = [...pattern].filter(character => slots.includes(character)).length;
    // the punctuation after the last slot, such as a height's closing "
    const closing = pattern.slice(Math.max(...[...pattern].map((character, index) => slots.includes(character) ? index : -1)) + 1);

    return (value, { partial }) => {
        // only letters and digits are typed, so a pasted (803) 555-1234 or 803.555.1234 reads the same
        const typed = [...(uppercase ? value.toUpperCase() : value)].filter(character => /[A-Za-z\d]/.test(character));
        let formatted = "";
        let next = 0;

        for (const slot of pattern) {
            if (next === typed.length) {
                break;
            }

            if (!slots.includes(slot)) {
                formatted += slot;
                continue;
            }

            if (!fits(slot, typed[next])) {
                return undefined;
            }

            formatted += typed[next++];
        }

        const isWhole = next === slotCount;
        // a length range is finished anywhere from its shorter length up, otherwise only at that length
        const isShort = isLengthRange ? minSlots !== undefined && next >= minSlots && next < slotCount : next === minSlots;

        // longer than the shape, or on blur neither the whole shape nor its shorter finished length
        if (next < typed.length || (!partial && next > 0 && !isWhole && !isShort)) {
            return undefined;
        }

        // closed as the box is left, or kept when it came closed, as a stored 5'9" does; never forced while typing, so a backspace can take it off
        if (closing && (isWhole || isShort) && (!partial || value.endsWith(closing))) {
            formatted += closing;
        }

        return formatted;
    };
}

/** The characters a shape writes in, which the caret steps over. */
export function getMaskSymbols({ pattern }: IInputMask): Array<string> {
    return [...new Set([...pattern].filter(character => !slots.includes(character)))];
}
