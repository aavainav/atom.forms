import { IViolationListDefinition } from "./violation-list-definition";
import { IViolation } from "./violation";

/** Normalizes a term for lookup, so a search matches whatever casing the code list was published in. */
function normalize(value: string): string {
    return value.trim().toLowerCase();
}

/** A statute or code normalized for comparing, so "56-5-1520" and "56-05-1520" read alike: lower case, split on anything but letters and digits, a number by its value. */
function normalizeStatute(value: string): string {
    return value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(part => /^\d+$/.test(part) ? String(Number(part)) : part).join("-");
}

/** Holds a loaded violation list and the indexes built over it. */
export class ViolationList {
    private byCode?: Map<string, IViolation>;
    private categories?: ReadonlyArray<string>;

    constructor(readonly definition: IViolationListDefinition, private readonly violations: ReadonlyArray<IViolation>) {
    }

    /** The list's distinct categories, alphabetically; empty when it has none. */
    public getCategories(): ReadonlyArray<string> {
        if (!this.categories) {
            const distinct = new Set<string>();

            for (const violation of this.violations) {
                if (violation.category) {
                    distinct.add(violation.category);
                }
            }

            this.categories = [...distinct].sort((a, b) => a.localeCompare(b));
        }

        return this.categories;
    }

    /** Finds the violation carrying the given code. */
    public findByCode(code: string): IViolation | undefined {
        if (!this.byCode) {
            this.byCode = new Map<string, IViolation>();

            for (const violation of this.violations) {
                // the first match wins, as legacy lists carry duplicates
                if (!this.byCode.has(violation.code)) {
                    this.byCode.set(violation.code, violation);
                }
            }
        }

        return code ? this.byCode.get(code) : undefined;
    }

    /** Finds the violation another report's charge means: the one row with its statute or code, told apart by description when the statute covers several; none when nothing matches or it isn't clear which. */
    public findMatch(statute: string, description?: string): IViolation | undefined {
        const key = normalizeStatute(statute);
        if (!key) {
            return undefined;
        }

        const candidates = this.violations.filter(violation => normalizeStatute(violation.code) === key || (!!violation.statute && normalizeStatute(violation.statute) === key));

        if (candidates.length === 1) {
            return candidates[0];
        }

        const named = description ? normalize(description) : "";
        const described = named ? candidates.filter(violation => normalize(violation.description) === named) : [];

        return described.length === 1 ? described[0] : undefined;
    }

    /** Gets every violation in the list. */
    public getViolations(): ReadonlyArray<IViolation> {
        return this.violations;
    }

    /** Finds violations matching `term` in code, statute or description, within `category` if named; code and statute prefix matches first. */
    public search(term: string, category?: string): ReadonlyArray<IViolation> {
        const within = category
            ? this.violations.filter(violation => violation.category === category)
            : this.violations;

        const match = normalize(term);
        if (!match) {
            return within;
        }

        const prefixed: Array<IViolation> = [];
        const contained: Array<IViolation> = [];

        for (const violation of within) {
            const code = normalize(violation.code);
            const statute = violation.statute ? normalize(violation.statute) : "";

            if (code.startsWith(match) || (statute && statute.startsWith(match))) {
                prefixed.push(violation);
            }
            else if (code.includes(match) || statute.includes(match) || normalize(violation.description).includes(match)) {
                contained.push(violation);
            }
        }

        return [...prefixed, ...contained];
    }
}
