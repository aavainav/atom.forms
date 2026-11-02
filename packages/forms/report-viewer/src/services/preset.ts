import { IAuditController, IPresetSkip } from "@forms/audit";
import { isExternalContent, isFieldGroup, FormModel, IControllerManager, IReportData, ReadOnlyFields } from "@forms/core";
import { createService, Singleton } from "@shrub/core";

import { IReportPreset, IReportViewerDataManager } from "./report-viewer";

export const IPresetService = createService<IPresetService>("report-viewer-preset-service");

/** A list of pages the report has, and how many pages it holds. */
export interface IPageList {
    readonly count: number;
    /** The list's name for the officer, such as "Persons". */
    readonly label: string;
    /** The list's name in the report's data, such as `persons`. */
    readonly list: string;
}

/** The pages a preset would add to one list of pages. */
export interface IPagesAdded {
    readonly added: number;
    /** The list's name for the officer, such as "Persons". */
    readonly label: string;
    /** The list's name in the report's data, such as `persons`. */
    readonly list: string;
}

/** The fields a preset would set on one page, or on the report itself. */
export interface IPlannedGroup {
    /** The paths of the fields, such as `agencyCity` or `persons[1].first`. */
    readonly fields: ReadonlyArray<string>;
    /** Where the fields sit, for the officer, such as "Persons, page 2". Absent for the report's own. */
    readonly title?: string;
}

/** What applying a preset to the report as it stands comes to. */
export interface IPresetPlan {
    /** What is left of the preset's data, in the same shape. */
    readonly data: Record<string, unknown>;
    /** The paths `data` would set. */
    readonly fields: ReadonlyArray<string>;
    /** The same paths, sorted under the page they sit on, the report's own first. */
    readonly groups: ReadonlyArray<IPlannedGroup>;
    /** The pages the preset would add. */
    readonly pages: ReadonlyArray<IPagesAdded>;
    /** The preset's locks cut down to what is still in `data`, so only a lock actually applied is remembered. */
    readonly readOnlyFields?: ReadOnlyFields<IReportData>;
    /** What the preset carried and left alone, and why. */
    readonly skipped: ReadonlyArray<IPresetSkip>;
}

/** One field a preset could be saved from, with the value it holds now, which is the officer's own to see. */
export interface ISavableField {
    /** The field's key in the report's data. */
    readonly key: string;
    /** The field's name for the officer, such as "Agency City". */
    readonly label: string;
    /** The field's path in the report's data, such as `agencyCity` or `persons[1].first`. */
    readonly path: string;
    readonly value: unknown;
}

/** The answered fields in one place on the report: the report itself, or one page of a list of pages. */
export interface ISavableGroup {
    readonly fields: ReadonlyArray<ISavableField>;
    /** The page's position in its list, counting from zero. Absent for the report itself. */
    readonly index?: number;
    /** The list the page is in, such as `persons`. Absent for the report itself. */
    readonly list?: string;
    /** Where the fields sit, for the officer: "The report", or "Persons, page 2". */
    readonly title: string;
}

/** What the user has chosen to save. */
export interface ISaveRequest {
    /** The lists to keep the number of pages of, blank. */
    readonly pageCounts: ReadonlySet<string>;
    /** The paths ticked, such as `agencyName` or `persons[1].nonMotoristUnitType`. */
    readonly selected: ReadonlySet<string>;
    /** What the preset is called. */
    readonly title: string;
}

/** Defines the service that works out what a preset does to a report, what of a report can be kept as a preset, and applies, saves and deletes them. */
export interface IPresetService {
    /** Applies the preset in one undoable change and records what it changed and skipped; rejects if it cannot or the report was edited meanwhile. */
    apply(controllers: IControllerManager, preset: IReportPreset, overwrite: boolean): Promise<IPresetPlan>;
    /** Whether the preset is for the variant the form is in. A preset naming none is for the form's default; every preset is for a form with no variants. */
    fitsVariant(preset: IReportPreset, form: FormModel<any>): boolean;
    /** The lists of pages the report has, so a preset can keep the number of pages of one. */
    getPageLists(current: IReportData): ReadonlyArray<IPageList>;
    /** What a preset could be saved from, grouped by where it sits: answered, not locked, and not the report's own identity. */
    getSavableGroups(current: IReportData, locked?: ReadOnlyFields<IReportData>): ReadonlyArray<ISavableGroup>;
    /** Spells a contract key out for the officer: `personHeaderPersonType` reads "Person Header Person Type". */
    humanize(key: string): string;
    /** Whether a field holds an answer; an unchecked box, a zero and an empty option box count as unanswered. */
    isAnswered(value: unknown): boolean;
    /** Works out what applying the preset would do: never a locked field, an answered one only when overwriting. */
    plan(preset: IReportPreset, current: IReportData, locked: ReadOnlyFields<IReportData> | undefined, overwrite: boolean): IPresetPlan;
    /** Has the host delete a preset the user saved, and records that it was deleted. Rejects, recording nothing, when the host cannot or will not. */
    remove(controllers: IControllerManager, dataManager: IReportViewerDataManager<any>, id: string): Promise<void>;
    /** Has the host keep a preset of what was ticked, and records it by field names only; rejects if the host cannot or refuses. */
    save(controllers: IControllerManager, dataManager: IReportViewerDataManager<any>, request: ISaveRequest): Promise<IReportPreset>;
    /** Builds a preset's data from what was ticked, by path such as `agencyName` or `persons[1].nonMotoristUnitType`. `pageCounts` are lists to keep the number of pages of, blank. */
    toPresetData(current: IReportData, selected: ReadonlySet<string>, pageCounts: ReadonlySet<string>): Record<string, unknown>;
}

/** What planning and saving borrow of the service they belong to, so that a service that changes either changes them too. */
type PresetRules = Pick<IPresetService, "humanize" | "isAnswered">;

interface IContext {
    readonly overwrite: boolean;
    readonly pages: Array<IPagesAdded>;
    readonly rules: PresetRules;
    readonly skipped: Array<IPresetSkip>;
    readonly written: Array<string>;
}

// the report's variant is its identity too, not a field a preset could be saved from
const identityKeys: ReadonlySet<string> = new Set(["id", "name", "revision", "source", "status", "type", "variant", "version", "workflow"]);

/** Matches the page a path sits on, such as `persons[1].`, at the start of it. */
const pageOf = /^(\w+)\[(\d+)\]\./;

/** Matches a path into a page, such as `persons[1].nonMotoristUnitType`. */
const pagePath = /^(\w+)\[(\d+)\]\.(\w+)$/;

/** An option box, which holds its answer in its value: it reports a blank one when it is left alone. */
function isOptionBox(value: unknown): value is { readonly value: unknown } {
    return typeof value === "object" && value !== null && !Array.isArray(value) && "value" in value && "description" in value;
}

function isList(value: unknown): value is ReadonlyArray<unknown> {
    return Array.isArray(value) && value.some(isFieldGroup);
}

/** What locks a field inside a record or a page: the mark of its own, or the one on the whole of what holds it. */
function getLock(locked: unknown, key: string | number): unknown {
    if (locked === true) {
        return true;
    }

    if (typeof key === "number") {
        return Array.isArray(locked) ? locked[key] : undefined;
    }

    return isFieldGroup(locked) ? locked[key] : undefined;
}

/** Whether the report already holds what the preset sets; text whatever its case, since a field kept in capitals holds "COLUMBIA" for a preset's "Columbia". */
function isSame(wanted: unknown, current: unknown): boolean {
    if (typeof wanted === "string" && typeof current === "string") {
        return wanted.toUpperCase() === current.toUpperCase();
    }

    return JSON.stringify(wanted) === JSON.stringify(current);
}

/** Cuts what the preset wants down to what may be written, noting what it leaves alone and what it sets. */
function cut(wanted: unknown, current: unknown, locked: unknown, path: string, context: IContext): unknown {
    if (isFieldGroup(wanted)) {
        const kept: Record<string, unknown> = {};

        for (const [key, value] of Object.entries(wanted)) {
            const left = cut(value, isFieldGroup(current) ? current[key] : undefined, getLock(locked, key), path ? `${path}.${key}` : key, context);

            if (left !== undefined) {
                kept[key] = left;
            }
        }

        return Object.keys(kept).length > 0 ? kept : undefined;
    }

    if (Array.isArray(wanted) && wanted.some(isFieldGroup)) {
        // pages pair by position, and one with nothing to write keeps its place as an empty record
        const have = Array.isArray(current) ? current.length : 0;
        const items = wanted.map((item, index) => cut(item, Array.isArray(current) ? current[index] : undefined, getLock(locked, index), `${path}[${index}]`, context) ?? {});

        if (wanted.length > have) {
            context.pages.push({ added: wanted.length - have, label: context.rules.humanize(path), list: path });
        }

        return wanted.length > have || items.some(item => isFieldGroup(item) && Object.keys(item).length > 0) ? items : undefined;
    }

    // one value: a field, an option box's pair, or a list of plain values. already what the preset sets is nothing to do
    if (isSame(wanted, current)) {
        return undefined;
    }

    if (locked) {
        context.skipped.push({ field: path, reason: "locked" });
        return undefined;
    }

    if (!context.overwrite && context.rules.isAnswered(current)) {
        context.skipped.push({ field: path, reason: "answered" });
        return undefined;
    }

    context.written.push(path);

    return wanted;
}

/** Leaves out the fields the report does not carry (another variant's), keeping lists of pages. */
function onForm(data: Record<string, unknown>, current: IReportData): Record<string, unknown> {
    return Object.fromEntries(Object.entries(data).filter(([key, value]) => key in current || isList(value)));
}

/** Cuts the locks down to the fields still there to lock. */
function cutLocks(locks: unknown, kept: unknown): unknown {
    if (kept === undefined) {
        return undefined;
    }

    if (isFieldGroup(locks) && isFieldGroup(kept)) {
        const cutDown: Record<string, unknown> = {};

        for (const [key, lock] of Object.entries(locks)) {
            const inner = cutLocks(lock, kept[key]);

            if (inner !== undefined) {
                cutDown[key] = inner;
            }
        }

        return Object.keys(cutDown).length > 0 ? cutDown : undefined;
    }

    if (Array.isArray(locks) && Array.isArray(kept)) {
        const cutDown = locks.map((lock, index) => cutLocks(lock, kept[index]));
        return cutDown.some(lock => lock !== undefined) ? cutDown : undefined;
    }

    return locks || undefined;
}

/** Sorts the paths under the page they sit on, the report's own first, each page titled for the officer. */
function toPlannedGroups(fields: ReadonlyArray<string>, rules: PresetRules): ReadonlyArray<IPlannedGroup> {
    const groups = new Map<string | undefined, Array<string>>([[undefined, []]]);

    for (const field of fields) {
        const match = pageOf.exec(field);
        const title = match ? `${rules.humanize(match[1])}, page ${Number(match[2]) + 1}` : undefined;

        groups.set(title, [...(groups.get(title) ?? []), field]);
    }

    return [...groups].filter(([, members]) => members.length > 0).map(([title, members]) => ({ fields: members, title }));
}

/** The answered, unlocked single fields of a record, each at `prefix`. A value that is itself a record, or a list of them, is not one, and a drawing is never kept in a preset. */
function toFields(record: Record<string, unknown>, locks: Record<string, unknown>, prefix: string, rules: PresetRules): ReadonlyArray<ISavableField> {
    return Object.entries(record)
        .filter(([key, value]) => rules.isAnswered(value) && !locks[key] && !isFieldGroup(value) && !isList(value) && !isExternalContent(value))
        .map(([key, value]) => ({ key, label: rules.humanize(key), path: prefix ? `${prefix}.${key}` : key, value }));
}

@Singleton
export class PresetService implements IPresetService {
    async apply(controllers: IControllerManager, preset: IReportPreset, overwrite: boolean): Promise<IPresetPlan> {
        const controller = controllers.getFormController();
        const base = controller.form;

        // the panel offers no such preset, but a host applying one from its own launcher is refused too
        if (!this.fitsVariant(preset, base)) {
            throw new Error(`"${preset.title}" is not for this version of the form.`);
        }

        // planned against the form as it stands now, since that is what it is applied to
        const plan = this.plan(preset, base.extractData(), base.readOnlyFields, overwrite);

        // nothing to write is nothing to do, and nothing to record
        if (plan.fields.length === 0 && plan.pages.length === 0) {
            return plan;
        }

        // the lock a host preset carries is applied with it
        const populated = await base.populate({ data: { ...plan.data, name: base.name, status: base.status, type: base.type, version: base.version }, readOnlyFields: plan.readOnlyFields });
        // numbers are the host's: a preset never changes one, and a page it adds starts blank, for the host to number below
        const kept = populated.clearAssignedNumbers().copyAssignedNumbers(base);

        // populate can take a moment on a form that adds pages, and a form edited meanwhile would be written over
        if (controller.form !== base) {
            throw new Error("The report changed while the preset was being applied. Apply it again.");
        }

        controller.update({ update: () => kept, reason: { kind: "preset-applied", preset: preset.id } });
        controllers.getController<IAuditController>(IAuditController).recordPresetSkipped(preset.id, plan.skipped);
        // pages it adds take their numbers as any added page does; the banner says if the host can't give them
        await controller.fillNumbers();

        return plan;
    }

    fitsVariant(preset: IReportPreset, form: FormModel<any>): boolean {
        const current = form.getVariant();

        return current === undefined || (preset.variants ?? [form.getDefaultVariant()!.id]).includes(current);
    }

    getPageLists(current: IReportData): ReadonlyArray<IPageList> {
        const lists: Array<IPageList> = [];

        for (const [list, value] of Object.entries(current)) {
            if (isList(value)) {
                lists.push({ count: value.length, label: this.humanize(list), list });
            }
        }

        return lists;
    }

    getSavableGroups(current: IReportData, locked?: ReadOnlyFields<IReportData>): ReadonlyArray<ISavableGroup> {
        const locks: Record<string, unknown> = isFieldGroup(locked) ? locked : {};
        const own = toFields(Object.fromEntries(Object.entries(current).filter(([key]) => !identityKeys.has(key))), locks, "", this);
        const pages: Array<ISavableGroup> = [];

        for (const [list, value] of Object.entries(current)) {
            if (!isList(value)) {
                continue;
            }

            const listLocks = locks[list];

            value.forEach((page, index) => {
                const pageLocks = Array.isArray(listLocks) ? listLocks[index] : undefined;

                // a mark on the whole list, or on the whole page, closes every field on it
                if (!isFieldGroup(page) || listLocks === true || pageLocks === true) {
                    return;
                }

                pages.push({ fields: toFields(page, isFieldGroup(pageLocks) ? pageLocks : {}, `${list}[${index}]`, this), index, list, title: `${this.humanize(list)}, page ${index + 1}` });
            });
        }

        return [{ fields: own, title: "The report" }, ...pages].filter(group => group.fields.length > 0);
    }

    humanize(key: string): string {
        const spaced = key.replace(/([A-Z])/g, " $1").trim();

        return spaced.charAt(0).toUpperCase() + spaced.slice(1);
    }

    isAnswered(value: unknown): boolean {
        if (isOptionBox(value)) {
            return this.isAnswered(value.value);
        }

        return !(value === undefined || value === null || value === "" || value === false || value === 0 || (Array.isArray(value) && value.length === 0));
    }

    plan(preset: IReportPreset, current: IReportData, locked: ReadOnlyFields<IReportData> | undefined, overwrite: boolean): IPresetPlan {
        const context: IContext = { overwrite, pages: [], rules: this, skipped: [], written: [] };
        const cutDown = cut(onForm(preset.data, current), current, locked, "", context);
        const data = isFieldGroup(cutDown) ? cutDown : {};

        return {
            data,
            fields: context.written,
            groups: toPlannedGroups(context.written, this),
            pages: context.pages,
            readOnlyFields: cutLocks(preset.readOnlyFields, data) as ReadOnlyFields<IReportData> | undefined,
            skipped: context.skipped
        };
    }

    async remove(controllers: IControllerManager, dataManager: IReportViewerDataManager<any>, id: string): Promise<void> {
        if (!dataManager.deletePreset) {
            throw new Error("The host cannot delete presets.");
        }

        await dataManager.deletePreset(id);
        controllers.getController<IAuditController>(IAuditController).recordPresetDeleted(id);
    }

    async save(controllers: IControllerManager, dataManager: IReportViewerDataManager<any>, { pageCounts, selected, title }: ISaveRequest): Promise<IReportPreset> {
        if (!dataManager.writePreset) {
            throw new Error("The host cannot keep presets.");
        }

        const form = controllers.getFormController().form;
        // a number belongs to this report alone, so a preset never carries one
        const current = form.clearAssignedNumbers().extractData();
        const variant = form.getVariant();
        // stamped with the variant it was saved from, since its data holds only that variant's fields
        const saved: IReportPreset = { data: this.toPresetData(current, selected, pageCounts), id: crypto.randomUUID(), isPersonal: true, title, ...(variant ? { variants: [variant] } : {}) };

        await dataManager.writePreset(saved);
        controllers.getController<IAuditController>(IAuditController).recordPresetSaved(saved.id, [...selected, ...pageCounts]);

        return saved;
    }

    toPresetData(current: IReportData, selected: ReadonlySet<string>, pageCounts: ReadonlySet<string>): Record<string, unknown> {
        const data: Record<string, unknown> = {};
        const lists = new Map<string, Array<Record<string, unknown>>>();

        const pagesOf = (list: string): Array<Record<string, unknown>> => {
            const pages = lists.get(list) ?? [];
            lists.set(list, pages);

            return pages;
        };

        for (const path of selected) {
            const match = pagePath.exec(path);

            if (!match) {
                data[path] = current[path];
                continue;
            }

            const [, list, position, key] = match;
            const index = Number(position);
            const source = current[list];
            const page = Array.isArray(source) ? source[index] : undefined;
            const pages = pagesOf(list);

            // positions before this one are held by empty records, so the page lands where it was
            while (pages.length <= index) {
                pages.push({});
            }

            pages[index][key] = isFieldGroup(page) ? page[key] : undefined;
        }

        for (const list of pageCounts) {
            const source = current[list];
            const pages = pagesOf(list);

            while (pages.length < (Array.isArray(source) ? source.length : 0)) {
                pages.push({});
            }
        }

        for (const [list, pages] of lists) {
            data[list] = pages;
        }

        return data;
    }
}
