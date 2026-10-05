import { IValueListDefinition } from "./value-list-definition";
import { IChildValueListOption, IValueListOption } from "./value-list-option";

const emptyOptions: ReadonlyArray<IValueListOption> = [];

/** Separates a parent's value from a child list's key; no list carries a pipe, and the generator refuses one. */
const keySeparator = "|";

/** Normalizes a description for lookup, so a name that arrived from a drop matches the list's own casing. */
function normalize(description: string): string {
    return description.trim().toLowerCase();
}

/** Holds a loaded value list and the indexes built over it. */
export class ValueList {
    private byDescription?: Map<string, IValueListOption>;
    private byParent?: Map<string, Array<IValueListOption>>;
    private byValue?: Map<string, IValueListOption>;

    constructor(readonly definition: IValueListDefinition, private readonly options: ReadonlyArray<IValueListOption>) {
    }

    /** Finds the option by description, ignoring case and whitespace; a child list needs the parent's value. */
    public findByDescription(description: string, parentValue?: string): IValueListOption | undefined {
        if (!this.byDescription) {
            this.byDescription = this.buildIndex(option => normalize(option.description));
        }

        const match = normalize(description);

        return match ? this.byDescription.get(this.getIndexKey(match, parentValue)) : undefined;
    }

    /** Finds the option carrying the given code, within the parent's options when this is a child list. */
    public findByValue(value: string, parentValue?: string): IValueListOption | undefined {
        if (!this.byValue) {
            this.byValue = this.buildIndex(option => option.value);
        }

        return value ? this.byValue.get(this.getIndexKey(value, parentValue)) : undefined;
    }

    /** Gets every option, or only those hanging off `parentValue` when this is a child list. */
    public getOptions(parentValue?: string): ReadonlyArray<IValueListOption> {
        if (!this.definition.parentId) {
            return this.options;
        }

        // a child list with no parent chosen has no options at all, rather than all of them
        return parentValue ? this.getByParent().get(parentValue) ?? emptyOptions : emptyOptions;
    }

    private buildIndex(getKey: (option: IValueListOption) => string): Map<string, IValueListOption> {
        const index = new Map<string, IValueListOption>();

        for (const option of this.options) {
            // the first match wins, as legacy lists carry duplicates
            const key = this.getIndexKey(getKey(option), (<IChildValueListOption>option).parentValue);

            if (!index.has(key)) {
                index.set(key, option);
            }
        }

        return index;
    }

    private getByParent(): Map<string, Array<IValueListOption>> {
        if (!this.byParent) {
            this.byParent = new Map<string, Array<IValueListOption>>();

            for (const option of this.options) {
                const parentValue = (<IChildValueListOption>option).parentValue;

                // a child row with no parent is unreachable, so skipped
                if (parentValue) {
                    const group = this.byParent.get(parentValue);

                    group ? group.push(option) : this.byParent.set(parentValue, [option]);
                }
            }
        }

        return this.byParent;
    }

    private getIndexKey(key: string, parentValue?: string): string {
        return this.definition.parentId ? `${parentValue ?? ""}${keySeparator}${key}` : key;
    }
}
