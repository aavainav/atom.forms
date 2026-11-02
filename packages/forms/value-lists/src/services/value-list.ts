import { createService, Singleton } from "@shrub/core";

import { IValueListDefinition, IValueListOption, ValueList } from "../models";

export const IValueListService = createService<IValueListService>("forms-value-list-service");
export const IValueListRegistrationService = createService<IValueListRegistrationService>("forms-value-list-registration-service");

const emptyOptions: ReadonlyArray<IValueListOption> = [];

/** Resolves the value lists behind option fields, by id, a child list naming its parent. */
export interface IValueListService {
    /** The ids of every registered list. */
    readonly listIds: ReadonlyArray<string>;

    /** Finds the option by description, how a dropped name becomes a code; a child list needs the parent's value. */
    findByDescription(listId: string, description: string, parentValue?: string): Promise<IValueListOption | undefined>;
    /** Finds the option in a list carrying the given code, within the parent's options on a child list. */
    findByValue(listId: string, value: string, parentValue?: string): Promise<IValueListOption | undefined>;
    /** Finds the option some text names: by its code as written, then in capitals ("sc" for "SC"), then by its description; how a dropped code or name becomes an option. */
    findByValueOrDescription(listId: string, text: string, parentValue?: string): Promise<IValueListOption | undefined>;
    /** Loads a list's options, or only those under `parentValue` when it has a parent -- a child list with no parent value has none, answered without loading the list at all. */
    getOptions(listId: string, parentValue?: string): Promise<ReadonlyArray<IValueListOption>>;
    /** Gets the id of the list the given list hangs off, or undefined when it hangs off nothing. */
    getParentId(listId: string): string | undefined;
}

/** Defines the service for registering value lists. */
export interface IValueListRegistrationService {
    /** Registers a value list. A list registered under an id already in use replaces it outright. */
    registerList(definition: IValueListDefinition): void;
}

@Singleton
export class ValueListService implements IValueListService, IValueListRegistrationService {
    private readonly definitions: Map<string, IValueListDefinition> = new Map<string, IValueListDefinition>();
    private readonly lists: Map<string, Promise<ValueList>> = new Map<string, Promise<ValueList>>();

    get listIds(): ReadonlyArray<string> {
        return Array.from(this.definitions.keys());
    }

    public async findByDescription(listId: string, description: string, parentValue?: string): Promise<IValueListOption | undefined> {
        return (await this.getList(this.getDefinition(listId))).findByDescription(description, parentValue);
    }

    public async findByValue(listId: string, value: string, parentValue?: string): Promise<IValueListOption | undefined> {
        return (await this.getList(this.getDefinition(listId))).findByValue(value, parentValue);
    }

    public async findByValueOrDescription(listId: string, text: string, parentValue?: string): Promise<IValueListOption | undefined> {
        const list = await this.getList(this.getDefinition(listId));

        return list.findByValue(text, parentValue) ?? list.findByValue(text.toUpperCase(), parentValue) ?? list.findByDescription(text, parentValue);
    }

    public async getOptions(listId: string, parentValue?: string): Promise<ReadonlyArray<IValueListOption>> {
        const definition = this.getDefinition(listId);

        // no parent chosen yet, so the child list's chunk is not fetched
        if (definition.parentId && !parentValue) {
            return emptyOptions;
        }

        return (await this.getList(definition)).getOptions(parentValue);
    }

    public getParentId(listId: string): string | undefined {
        return this.getDefinition(listId).parentId;
    }

    public registerList(definition: IValueListDefinition): void {
        // replacing is the point: a host serves a built-in list by registering over its id
        this.definitions.set(definition.id, definition);
        this.lists.delete(definition.id);
    }

    private getDefinition(listId: string): IValueListDefinition {
        const definition = this.definitions.get(listId);

        if (!definition) {
            throw new Error(`No value list has been registered with the id '${listId}'.`);
        }

        return definition;
    }

    private getList(definition: IValueListDefinition): Promise<ValueList> {
        let pending = this.lists.get(definition.id);

        if (!pending) {
            // the promise is cached so concurrent selects share a load; a rejection is not cached
            pending = definition.load()
                .then(options => new ValueList(definition, options))
                .catch(error => {
                    this.lists.delete(definition.id);
                    throw error;
                });

            this.lists.set(definition.id, pending);
        }

        return pending;
    }
}
