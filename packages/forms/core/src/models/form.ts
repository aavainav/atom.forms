import { z } from "zod";

import { Definition } from "./definition";
import { Entity, EntityConstructor, IEntity, IEntityCreateOptions } from "./entity";
import { IField, FieldDisabledReason, FieldModel, TValueType } from "./field";
import { AnyFieldDefinition, FieldDefinition, PersonalInformationKind } from "./field-definition";
import { IFieldPlacement } from "./field-locator";
import { IFormMigration, IMigrationResult } from "./form-migration";
import { IAppliedFormSettings, IFormSettings, IFormSettingsOverrides, ISkippedFormSetting } from "./form-settings";
import { IFormVariant } from "./form-variant";
import { HiddenFieldModel } from "./hidden-field";
import { AssignNumber } from "./numbering";

import { PageModel } from "./page";
import { PageCollection } from "./page-collection";
import { PageDefinition } from "./page-definition";
import { IPageLink } from "./page-link";
import { IPrintCopy } from "./print-copy";
import { SectionCollection } from "./section-collection";
import { ISectionCollectionDefinition, SectionCollectionDefinition } from "./section-collection-definition";
import { SectionModel } from "./section";
import { ISectionDefinition, AnySectionDefinition, SectionDefinition } from "./section-definition";
import { ISchema } from "./schema";
import { BehaviorCollection } from "../behaviors/behavior-collection";
import { FieldBehavior } from "../behaviors/field-behavior";
import { IRuleHint, Rule } from "../validation/rule";
import { RuleCollection } from "../validation/rule-collection";
import { RuleContext } from "../validation/rule-context";
import { IRuleIssue, RuleIssueSeverity } from "../validation/rule-issue";
import { RuleIssueCollection } from "../validation/rule-issue-collection";
import { IWorkflow, IWorkflowEntry } from "./workflow";

import { IFormMapper, IPopulateData, ReadOnlyFields } from "../mapping/form-mapper";
import { IPrefillCandidate, IReportPrefill, IReportReference, FindOption, FindViolation } from "../mapping/data/report-prefill";
import { IReportData } from "../mapping/data/report-data";
import { mergeReadOnlyFields } from "../mapping/merge-read-only-fields";
import { formSettingsSchema } from "../schemas/form-settings";
import { withChanges } from "../utils/clone";

/** How a form renders: "editable" allows edits and the add/delete/import affordances; "viewable" is a locked snapshot, styled like a printed record; "reviewable" is viewable that a reviewer can also comment on. */
export type FormMode = "editable" | "reviewable" | "viewable";
export type FormModelConstructor<TForm extends FormModel<any>> = new (options?: IEntityCreateOptions) => TForm;
export type FormStatus = "approved" | "canceled" | "draft" | "inProgress" | "inReview" | "issued" | "rejected" | "voided";
export type FormType = "crash" | "citation" | "tow" | "warning" | "none";
/** Why the officer can't add or remove a page of a repeating set. */
export type PageChangeBlocker = "atLimit" | "firstPage" | "locked";

/** Changes one page of a form. */
type ChangePage = (page: PageModel, pageDefinition: PageDefinition) => PageModel;

/** Replaces a field, given its definition too. */
type MapField = (field: FieldModel<TValueType>, definition: AnyFieldDefinition) => FieldModel<TValueType>;

/** The reasons a shared field's copy on another page takes from the first page's; the mode and the page are the form's. */
const copiedReasons: ReadonlyArray<FieldDisabledReason> = ["answer", "form", "host", "workflow"];

/** Every status, as a record so that a status added to `FormStatus` will not compile until it is added here too. `@forms/workflow` checks a status a report is stored with against this when the report is loaded. */
export const knownStatuses: Readonly<Record<FormStatus, true>> = { approved: true, canceled: true, draft: true, inProgress: true, inReview: true, issued: true, rejected: true, voided: true };

/** A form's hints, sorted when its rules are added: those always shown, by box, and those shown only while their conditions hold. */
interface IHintPlan {
    /** The texts each box always shows, by its field definition. */
    readonly always: ReadonlyMap<AnyFieldDefinition, ReadonlyArray<string>>;
    /** The hints that show only while their rules' conditions hold, checked again as answers change. */
    readonly conditional: ReadonlyArray<IConditionalHint>;
}

/** A hint shown only while its conditions hold, with the rule whose pages and rows it is read on. */
interface IConditionalHint {
    /** The hint itself: its text, the box it goes under and the conditions it shows under. */
    readonly hint: IRuleHint;
    /** The rule it came from, which says which pages and rows its condition is read on. */
    readonly rule: Rule;
}

/** A box a conditional hint can go under, and the texts of those whose conditions hold now. */
interface IConditionalBox {
    /** The box's field definition. */
    readonly definition: AnyFieldDefinition;
    /** The box on one page, or one row of a section collection. */
    readonly field: FieldModel<TValueType>;
    /** The texts of the conditional hints on this box whose conditions hold now. */
    readonly texts: Array<string>;
}

/** One step of the behavior pass: a box with behaviors, run after every field they watch. */
interface IBehaviorStep {
    /** The box the behaviors act on. */
    readonly definition: AnyFieldDefinition;
    /** Its behaviors, in the order they were added. */
    readonly behaviors: ReadonlyArray<FieldBehavior>;
}

/** A form's answer to whether it is dirty, kept with the form it was worked out for. */
interface IDirtyCheck {
    /** The form the answer is for. */
    readonly form: FormModel<any>;
    /** Whether its data differs from the snapshot. */
    readonly isDirty: boolean;
}

/** Identifies a form registered with the form catalog. A missing version resolves to the latest. */
export interface IFormIdentity {
    /** The form's name in the catalog. */
    readonly name: string;
    /** The edition of the form; the latest when omitted. */
    readonly version?: string;
}

/** Defines the model properties of a form. */
export interface IForm {
    /** The report's own identity, distinct from the catalog identity (name/version) -- undefined until it is first saved. */
    readonly id?: string;
    /** How many times the report has been saved. Restored from storage, advanced by `incrementRevision`. */
    readonly revision?: number;
    /** The display name of the form. */
    readonly name: string;
    /** A human-readable description of the form. */
    readonly description?: string;
    /** The status of the form. This will also determine if a watermark is needed to be displayed. */
    readonly status: FormStatus;
    /** The type of the form. */
    readonly type: FormType;
    /** The version of the form definition. */
    readonly version: string;
}

/** Defines the model of a form. */
export interface IFormModel<TData extends object> extends IEntity<PageDefinition> {
    /** The display name of the form. */
    readonly name: string;
    /** A human-readable description of the form. */
    readonly description?: string;
    /** What has been done to move the report along its workflow, oldest first. */
    readonly history: ReadonlyArray<IWorkflowEntry>;
    /** The reports written from this one, such as the citations a crash's people were given, each `pageId` the page on this report it was written for; saved with it as `linkedReports`. */
    readonly linkedReports: ReadonlyArray<IReportReference>;
    /** Translates this form to and from the data contract it publishes. A form without one can be neither extracted nor saved. */
    readonly mapper?: IFormMapper<any, TData>;
    /** How a report from an earlier edition is brought up to this one, a step per edition; empty on a form's first edition. */
    readonly migrations: ReadonlyArray<IFormMigration>;
    /** How the form renders. Defaults to "editable". */
    readonly mode: FormMode;
    /** The ways one of the form's pages points at another, as a person page at its unit. Empty for a form whose pages stand alone. */
    readonly pageLinks: ReadonlyArray<IPageLink>;
    /** The copies the form prints as, such as the one handed to the person cited; empty for a form printed whole. */
    readonly printCopies: ReadonlyArray<IPrintCopy>;
    /** Which of the contract's fields the host closed when it populated the form, so that a change made later can leave them alone. */
    readonly readOnlyFields?: ReadOnlyFields<TData>;
    /** How the form behaves: its type's defaults, with the host's overrides laid over them by `applySettings`. */
    readonly settings: IFormSettings;
    /** The report this one was written from, such as the crash a citation came out of; undefined for a report started on its own. */
    readonly source?: IReportReference;
    /** The status of the form. This will also determine if a watermark is needed to be displayed. */
    readonly status: FormStatus;
    /** The type of the form. */
    readonly type: FormType;
    /** The ids of the value lists this form's option fields draw on. */
    readonly valueListIds?: ReadonlyArray<string>;
    /** The blank forms a new report can start as, one of them flagged `isDefault`. Empty for a form with one shape. */
    readonly variants: ReadonlyArray<IFormVariant>;
    /** The version of the form definition. */
    readonly version: string;
    /** The violation list this citation draws its charges from, if any. */
    readonly violationListId?: string;
    /** The rules the form's reports move by. A form without one has no transitions, and its status is set directly. */
    readonly workflow?: IWorkflow;

    /** Creates and initializes a page for each child page definition, adding it to the form. */
    initialize(): Promise<this>;
    /** Returns a form reshaped as the given variant. Throws for an id the form does not declare. */
    applyVariant(id: string): Promise<this>;
    /** The variant flagged as the default; undefined for a form with no variants. Throws unless exactly one is flagged. */
    getDefaultVariant(): IFormVariant | undefined;
    /** The id of the variant the form is in; undefined for a form with no variants. */
    getVariant(): string | undefined;
    /** Adds the behaviors the form's boxes follow, orders them and runs them over the form as it stands. Throws for a cycle, or a behavior that can't say which row or page it means. */
    addBehaviorCollection(behaviorCollection: BehaviorCollection): this;
    /** Adds a page to the page collection for the specified page definition. */
    addPage(page: PageModel, pageDefinition: PageDefinition): this;
    /** Adds a rule collection used to validate the form. */
    addRuleCollection(ruleCollection: RuleCollection): this;
    /** Runs each box's behaviors whose fields changed since `previous`, each box after the fields it watches, so a change a behavior makes reaches the boxes watching it; with no `previous`, every field counts as arrived. Comes back as itself when nothing moved. Called after `addBehaviorCollection`, `populate` and every form controller update. */
    applyBehaviors(previous?: this): this;
    /** Returns the report started from what another handed it for one of its people, linked back to it; its coded answers are looked up with `findOption`, its charges with `findViolation`. */
    applyPrefill(prefill: IReportPrefill, findOption: FindOption, findViolation: FindViolation): Promise<this>;
    /** Returns the form with the host's overrides laid over its default settings, and the overrides it skipped: those it has no such setting for, or whose value is the wrong kind. */
    applySettings(overrides: IFormSettingsOverrides): IAppliedFormSettings<this>;
    /** Returns the form with a number asked for every blank box the host numbers, page by page, as a new report needs; the first the host can't give ends it, keeping those it gave. */
    assignNumbers(assign: AssignNumber): Promise<this>;
    /** Returns a new form whose reference for `getIsDirty()` is its own data, or the data of the form given -- what a save wrote, so anything typed while it was under way still reads dirty. */
    clean(reference?: this): this;
    /** Returns the form with its assigned numbers blanked: those given, or every one. */
    clearAssignedNumbers(numbers?: ReadonlyArray<string>): this;
    /** Returns the form with each blank box the host numbers filled from the same box on the same page (by id) of the form given. */
    copyAssignedNumbers(from: FormModel<any>): this;
    /** Returns the page given holding the first page of its set's shared sections, field by field, so it keeps its own field ids; the page as it was when it is the first or the set shares none. */
    copySharedSections<TPage extends PageModel>(pageDefinition: PageDefinition<TPage>, page: TPage): TPage;
    /** Words where a section sits on the form: "Unit 2 · Vehicle", "Person 1 · Passengers, Row 2"; a page is numbered only when it repeats and the section isn't shared. */
    describePlace(section: ISectionDefinition | ISectionCollectionDefinition, pageOrdinal?: number, sectionOrdinal?: number): string;
    /** Returns a form carrying at least `count` pages of the definition, creating and initializing any that are missing, as a mapper adding pages from a record does. */
    ensurePageCount(pageDefinition: PageDefinition, count: number): Promise<this>;
    /** Extracts this form's data through its own mapper, stamped with the identity it carries. A form without a mapper returns just the identity. */
    extractData(): IReportData;
    /** Gets the child entity registered for the specified page definition. */
    get<TPage>(pageDefinition: PageDefinition): TPage;
    /** Why the officer can't add a page of the repeating definition -- it or a paired partner is locked or at its limit -- or undefined when they can. A page a mapper or the form adds isn't held to it. */
    getAddPageBlocker(pageDefinition: PageDefinition): PageChangeBlocker | undefined;
    /** Gets the first field across all pages that matches the specified field definition. */
    getFirstField<TField extends FieldModel<TValueType>>(fieldDefinition: FieldDefinition<TField>): TField;
    /** Locates every field on every page, keyed by the field's id, in one walk of the form. */
    getFieldPlacements(): Map<string, IFieldPlacement>;
    /** Gets every field matching the specified field definition, grouped by the page it belongs to. */
    getFields<TField extends FieldModel<TValueType>>(fieldDefinition: FieldDefinition<TField>): Map<PageModel, Array<TField>>;
    /** Gets whether the form's data differs from what it held the last time `clean()` ran. A form without a mapper, or one that has never been cleaned, is never dirty. */
    getIsDirty(): boolean;
    /** Whether the report has never been saved: a saved one always has a revision. */
    getIsNew(): boolean;
    /** Returns the pages a page is linked to: the one its reference names, from the `from` side, or every page naming it, from the `to` side. None for a page outside the link. */
    getLinkedPages(link: IPageLink, page: PageModel): Array<PageModel>;
    /** Finds the id of the page instance a rule issue was raised on -- the one whose copy of the issue's field carries the same id -- so a page that repeats can tell which occurrence produced a given issue. Undefined when no page instance matches. */
    getPageIdForIssue(issue: IRuleIssue): string | undefined;
    /** Gets every page on the form, across all page definitions. */
    getPages(): Array<PageModel>;
    /** Gets the pages belonging to the specified page definition, or an empty array when the form has none. */
    getPagesFor(pageDefinition: PageDefinition): Array<PageModel>;
    /** What another report written for the person would start with; undefined for a person the report does not hold. A report never saved has one too, to review, but has nothing yet to link to, so it is not sent. */
    getPrefill(pageId: string): IReportPrefill | undefined;
    /** The people another report can be written for; none on a form that cannot start one. */
    getPrefillCandidates(): ReadonlyArray<IPrefillCandidate>;
    /** Why the officer can't remove the page of a repeating set -- it is the first, or it or a paired partner is locked -- or undefined when they can. */
    getRemovePageBlocker(pageDefinition: PageDefinition, pageId: string): PageChangeBlocker | undefined;
    /** Gets the rule collection used to validate the form. */
    getRuleCollection(): RuleCollection;
    /** The number the report is known by -- a citation's number, a crash report's -- for the report editor to show; undefined for a form without one, or before one is given. */
    getReportNumber(): string | undefined;
    /** What the report's number is called, such as "ticket number", for the report editor to name it in a sentence; "report number" unless the form says otherwise. */
    getReportNumberTerm(): string;
    /** The labels of the boxes still waiting for the host's number, on every page, each once; empty when none are. */
    getUnassignedNumbers(): Array<string>;
    /** Writes on each box what it asks for: its own hint, then its rules' that apply now. Comes back as itself unless a page is new or a conditional rule's condition moved, so most edits only look at the page ids. Called after `initialize`, `addRuleCollection`, `populate`, and every form controller update. */
    hintFields(): this;
    /** Returns a form with its revision advanced by one, for the record an actual save produces. */
    incrementRevision(): this;
    /** Whether pages of the definition are locked, so that none can be added or removed. */
    isPageSetLocked(pageDefinition: PageDefinition): boolean;
    /** Whether the section is locked, so that its fields, and anything that would write to them, are closed. */
    isSectionLocked(sectionDefinition: SectionDefinition): boolean;
    /** Whether an additional page's shared sections are locked, edited on the first page instead; its own sections stay open. */
    locksAdditionalPages(): boolean;
    /** Returns a form in which no page of the definition can be added or removed. Its fields are not closed; lock a section for that. */
    lockPageSet(pageDefinition: PageDefinition): this;
    /** Returns a form in which the section's fields are closed on every page, including a page added later, and stay closed. */
    lockSection(sectionDefinition: AnySectionDefinition): this;
    /** Returns a form with each page of the definition replaced by what `map` makes of it, only where one changed. */
    mapPages<TPage extends PageModel>(pageDefinition: PageDefinition, map: (page: TPage, index: number) => TPage): this;
    /** Brings a report saved on an earlier edition up to this one, step by step; one already on it, or naming none, comes back as it was, with no steps. Throws for an edition it has no step from. */
    migrate(data: IReportData): Promise<IMigrationResult>;
    /** Writes the numbers a form gives its pages and people, from where they sit now. Does nothing here; a form whose pages carry numbers overrides it, writing only a number that changes, so a form already numbered comes back as itself. Called after `initialize`, after `populate`, and after every form controller update. */
    numberPages(): this;
    /** Returns a new form with the given data applied through its own mapper. A form without a mapper returns itself unchanged. */
    populate(input: IPopulateData<IReportData>): this | Promise<this>;
    /** Returns a form whose boxes of the kinds given are blacked out, and every other drawn as usual; only how a box is drawn changes, never its value. */
    redact(kinds: ReadonlyArray<PersonalInformationKind>): this;
    /** Removes the page at the specified index from the page collection for the specified page definition. */
    removePage(index: number, pageDefinition: PageDefinition): this;
    /** Returns a form holding the reports given in place of those it held. */
    setLinkedReports(linkedReports: ReadonlyArray<IReportReference>): this;
    /** Sets the mode; anything but "editable" closes every field for the mode, and "editable" reopens what the mode closed, leaving each field's own lock. */
    setMode(mode: FormMode): this;
    /** Returns the form naming the report it was written from. */
    setSource(source: IReportReference): this;
    /** Returns a form with the given status, which determines the watermark stamped across its pages. */
    setStatus(status: FormStatus): this;
    /** Returns a form whose every page of the definition holds the first page's shared sections, as a page the officer adds is given them; a mapper writes them onto the first page and spreads them with this. */
    spreadSharedSections(pageDefinition: PageDefinition): this;
    /** Applies the given issue collection, marking every field on the form with the worst issue found on it -- an error outranks a warning -- or with none. */
    validate(issueCollection: RuleIssueCollection): this;
    /** Releases resources held by the form model, such as registered schemas and definitions. */
    dispose(): void;
}

/** Represents a form model that manages pages and their definitions within a form. */
export class FormModel<TData extends object> extends Entity<PageDefinition> implements IFormModel<TData> {
    public readonly description?: string;
    public readonly history: ReadonlyArray<IWorkflowEntry> = [];
    public readonly linkedReports: ReadonlyArray<IReportReference> = [];
    public readonly mapper?: IFormMapper<FormModel<TData>, TData>;
    public readonly migrations: ReadonlyArray<IFormMigration> = [];
    public readonly mode: FormMode = "editable";
    public readonly name: string;
    public readonly pageLinks: ReadonlyArray<IPageLink> = [];
    public readonly printCopies: ReadonlyArray<IPrintCopy> = [];
    public readonly readOnlyFields?: ReadOnlyFields<TData>;
    public readonly settings: IFormSettings = {};
    public readonly source?: IReportReference;
    public readonly status: FormStatus = "draft";
    public readonly type: FormType;
    public readonly valueListIds?: ReadonlyArray<string>;
    public readonly variants: ReadonlyArray<IFormVariant> = [];
    public readonly version: string;
    public readonly violationListId?: string;
    public readonly workflow?: IWorkflow;

    public readonly behaviorCollection: BehaviorCollection = new BehaviorCollection();
    public readonly ruleCollection: RuleCollection = new RuleCollection([]);

    /** Checks a host's overrides; each form type narrows it to its own settings. */
    protected readonly settingsSchema: z.ZodObject = formSettingsSchema;

    private readonly behaviorSteps: ReadonlyArray<IBehaviorStep> = [];
    private dirtyCheck?: IDirtyCheck;
    private readonly hintedPages: ReadonlySet<string> = new Set<string>();
    private readonly hintPlan: IHintPlan = { always: new Map(), conditional: [] };
    private readonly lockedPageSets: ReadonlySet<string> = new Set<string>();
    private readonly lockedSections: ReadonlySet<string> = new Set<string>();
    /** The data as it stood at the last `clean()`, serialized once there rather than on every check. */
    private readonly snapshot?: string;

    public async initialize(): Promise<this> {
        let form = this;

        for (const pageDefinition of form.getChildDefinitions()) {
            const page = await pageDefinition.createPage().initialize();
            form = form.addPage(page, pageDefinition);
        }

        return form.numberPages().planHints();
    }

    public async applyVariant(id: string): Promise<this> {
        throw new Error(`"${this.name}" has no variant called "${id}".`);
    }

    public getDefaultVariant(): IFormVariant | undefined {
        if (this.variants.length === 0) {
            return undefined;
        }

        const defaults = this.variants.filter(variant => variant.isDefault);

        if (defaults.length !== 1) {
            throw new Error(`"${this.name}" must flag exactly one of its variants as the default, and flags ${defaults.length}.`);
        }

        return defaults[0];
    }

    public getVariant(): string | undefined {
        return undefined;
    }

    public addBehaviorCollection(behaviorCollection: BehaviorCollection): this {
        const form = withChanges(this, { behaviorCollection: this.behaviorCollection.addBehaviorCollection(behaviorCollection) });

        // a behavior can move a number or a hint's condition
        return form.planBehaviors().numberPages().planHints();
    }

    public addPage(page: PageModel, pageDefinition: PageDefinition): this {
        if (this.isPageSetLocked(pageDefinition)) {
            throw new Error(`Pages of ${pageDefinition.name} cannot be added while they are locked.`);
        }

        const pageCollection = this.get<PageCollection>(pageDefinition);
        if (!pageCollection) {
            throw new Error("A page collection for the specified page definition does not exist.");
        }

        return this.set(pageDefinition, pageCollection.add(this.lockAddedPage(page, pageDefinition)));
    }

    public addRuleCollection(ruleCollection: RuleCollection): this {
        // new rules, new hints
        return withChanges(this, { ruleCollection: this.ruleCollection.addRuleCollection(ruleCollection) }).planHints();
    }

    public applyBehaviors(previous?: this): this {
        if (previous === this) {
            return this;
        }

        let form: this = this;

        for (const { definition, behaviors } of this.behaviorSteps) {
            for (const box of this.findContexts(definition)) {
                const before = previous?.findContext(box);
                const boxWas = before?.getField(definition);
                // answered by the edit itself, not by another behavior
                const isAnswered = !!boxWas && !box.getField(definition)!.hasSameValue(boxWas);

                for (const behavior of behaviors) {
                    // read on the form as the behaviors before have left it
                    const next = form.findContext(box)!;
                    const isChanged = !before || behavior.getWatchedFields().some(field => {
                        const now = next.getField(field);
                        const was = before.getField(field);
                        return !!now && (!was || !now.hasSameValue(was));
                    });

                    if (!isChanged) {
                        continue;
                    }

                    const current = next.getField(definition)!;
                    const changed = behavior.apply(current, { isAnswered, next, previous: before });

                    if (changed !== current) {
                        form = form.replaceField(definition, next, changed);
                    }
                }
            }
        }

        return form;
    }

    /** Only the link back, until a form says how another report's person fills it. */
    public async applyPrefill(prefill: IReportPrefill, _findOption: FindOption, _findViolation: FindViolation): Promise<this> {
        return this.setSource(prefill.source);
    }

    public applySettings(overrides: IFormSettingsOverrides): IAppliedFormSettings<this> {
        const skipped: Array<ISkippedFormSetting> = [];
        let accepted: IFormSettingsOverrides = {};

        // a key the host made up still arrives, and is skipped as unknown
        for (const key of Object.keys(overrides) as Array<keyof IFormSettingsOverrides>) {
            const schema = this.settingsSchema.shape[key];
            const value = overrides[key];

            if (value === undefined) {
                continue;
            }

            if (!schema) {
                skipped.push({ key, reason: "unknown" });
            } else if (!schema.safeParse(value).success) {
                skipped.push({ key, reason: "invalid" });
            } else {
                accepted = { ...accepted, [key]: value };
            }
        }

        return { form: withChanges(this, { settings: { ...this.settings, ...accepted } }), skipped };
    }

    public async assignNumbers(assign: AssignNumber): Promise<this> {
        let form = this;

        for (const pageDefinition of this.getChildDefinitions()) {
            for (const [pageOrdinal, page] of form.get<PageCollection>(pageDefinition).getPages<PageModel>().entries()) {
                const numbered = await page.assignNumbers(assign, pageOrdinal);

                if (numbered !== page) {
                    form = form.set(pageDefinition, form.get<PageCollection>(pageDefinition).replace(pageOrdinal, numbered));
                }

                // a page left waiting was refused, so no more are asked for
                if (numbered.getUnassignedNumbers().length > 0) {
                    return form;
                }
            }
        }

        return form;
    }

    public clean(reference: this = this): this {
        const cleaned = withChanges(this, { snapshot: this.mapper && JSON.stringify(this.mapper.extract(reference)) });

        // cleaned against itself, so clean by definition; against another form it is worked out when asked
        if (reference === this) {
            cleaned.dirtyCheck = { form: cleaned, isDirty: false };
        }

        return cleaned;
    }

    public clearAssignedNumbers(numbers?: ReadonlyArray<string>): this {
        return this.changePages(page => page.clearAssignedNumbers(numbers));
    }

    public copyAssignedNumbers(from: FormModel<any>): this {
        return this.changePages((page, pageDefinition) => {
            const source = from.get<PageCollection>(pageDefinition).findPageById(page.id!);
            return source ? page.copyAssignedNumbers(source) : page;
        });
    }

    public copySharedSections<TPage extends PageModel>(pageDefinition: PageDefinition<TPage>, page: TPage): TPage {
        const shared = pageDefinition.children.filter((child): child is SectionDefinition => child instanceof SectionDefinition && child.isShared);
        // the first page of a set has nothing to copy from, and is itself what every later page copies
        const source = this.get<PageCollection>(pageDefinition).pages[0];

        if (!shared.length || !source) {
            return page;
        }

        return shared.reduce((result, sectionDefinition) => {
            const from = source.get<SectionModel>(sectionDefinition);
            const section = sectionDefinition.children
                .filter((child): child is AnyFieldDefinition => child instanceof FieldDefinition)
                .reduce((target, fieldDefinition) => {
                    const field = from.get<FieldModel<TValueType>>(fieldDefinition);

                    const copy = target.get<FieldModel<TValueType>>(fieldDefinition).setValue(field.getValue());

                    return target.set(fieldDefinition, copiedReasons.reduce((result, reason) => result.setDisabled(reason, field.disabledReasons!.includes(reason)), copy));
                }, result.get<SectionModel>(sectionDefinition));

            return result.set(sectionDefinition, section);
        }, page);
    }

    public describePlace(section: ISectionDefinition | ISectionCollectionDefinition, pageOrdinal?: number, sectionOrdinal?: number): string {
        const page = section.getPageDefinition();
        const pageTitle = pageOrdinal !== undefined && this.getPagesFor(page).length > 1 && !section.isShared ? `${page.title} ${pageOrdinal + 1}` : page.title;
        const sectionTitle = sectionOrdinal === undefined ? section.title : `${section.title}, Row ${sectionOrdinal + 1}`;

        return `${pageTitle} · ${sectionTitle}`;
    }

    public async ensurePageCount(pageDefinition: PageDefinition, count: number): Promise<this> {
        let form = this;

        // initialize must be awaited, since it is what creates the page's sections and registers its dropzones
        while (form.get<PageCollection>(pageDefinition).pages.length < count) {
            form = form.addPage(await pageDefinition.createPage().initialize(), pageDefinition);
        }

        return form;
    }

    public extractData(): IReportData {
        const values = this.mapper ? this.mapper.extract(this) : {};

        // the form stamps its own identity, so saved data resolves back to it
        return {
            ...values,
            id: this.id,
            revision: this.revision,
            name: this.name,
            description: this.description,
            status: this.status,
            type: this.type,
            version: this.version,
            ...(this.source ? { source: this.source } : {}),
            ...(this.linkedReports.length ? { linkedReports: this.linkedReports } : {}),
            ...(this.workflow ? { workflow: { history: this.history, id: this.workflow.id, version: this.workflow.version } } : {})
        };
    }

    public get<TPage>(pageDefinition: PageDefinition): TPage {
        return super.get<TPage>(pageDefinition);
    }

    public getAddPageBlocker(pageDefinition: PageDefinition): PageChangeBlocker | undefined {
        // a pair is added together, so the partner's lock and limit count too
        const definitions = this.getPairedDefinitions(pageDefinition);

        if (definitions.some(definition => this.isPageSetLocked(definition))) {
            return "locked";
        }

        return definitions.some(definition => definition.maxPages !== undefined && this.getPagesFor(definition).length >= definition.maxPages) ? "atLimit" : undefined;
    }

    public getFirstField<TField extends FieldModel<TValueType>>(fieldDefinition: FieldDefinition<TField>): TField {
        const firstField = this.getFields<TField>(fieldDefinition).values().next().value?.[0];

        if (!firstField) {
            throw new Error("No field could be found for the specified field definition.");
        }

        return firstField;
    }

    public getFieldPlacements(): Map<string, IFieldPlacement> {
        const placements = new Map<string, IFieldPlacement>();

        for (const pageDefinition of this.getChildDefinitions()) {
            this.getPagesFor(pageDefinition).forEach((page, pageOrdinal) => {
                for (const sectionDefinition of pageDefinition.children as Array<AnySectionDefinition>) {
                    const value = page.get<SectionModel | SectionCollection<SectionModel>>(sectionDefinition);
                    const sections = value instanceof SectionCollection ? value.getSections<SectionModel>() : [value];

                    sections.forEach((section, sectionOrdinal) => {
                        for (const fieldDefinition of sectionDefinition.children) {
                            if (fieldDefinition instanceof FieldDefinition) {
                                const id = section.get<FieldModel<TValueType>>(fieldDefinition).id;

                                if (id) {
                                    placements.set(id, { definition: fieldDefinition, pageId: page.id!, pageOrdinal, sectionOrdinal });
                                }
                            }
                        }
                    });
                }
            });
        }

        return placements;
    }

    public getFields<TField extends FieldModel<TValueType>>(fieldDefinition: FieldDefinition<TField>): Map<PageModel, Array<TField>> {
        const fields: Map<PageModel, Array<TField>> = new Map<PageModel, Array<TField>>();

        const pageDefinition = fieldDefinition.getPageDefinition();
        const pageCollection = this.get<PageCollection>(pageDefinition);

        if (!pageCollection || pageCollection.pages.length === 0) {
            throw new Error(`Page collection is missing or empty for ${pageDefinition.name}.`);
        }

        this.getPages().forEach(page => {
            if (pageCollection.pages.includes(page)) {
                fields.set(page, page.getFields<TField>(fieldDefinition));
            }
        });

        return fields;
    }

    public getIsDirty(): boolean {
        // the form never changes, so it is worked out once; a copy of the form carries this along, so it names the form it is for
        if (this.dirtyCheck?.form !== this) {
            this.dirtyCheck = { form: this, isDirty: !!this.mapper && this.snapshot !== undefined && JSON.stringify(this.mapper.extract(this)) !== this.snapshot };
        }

        return this.dirtyCheck.isDirty;
    }

    public getIsNew(): boolean {
        return !this.revision;
    }

    public getLinkedPages(link: IPageLink, page: PageModel): Array<PageModel> {
        const pageDefinition = page.getDefinition<PageDefinition>();

        if (pageDefinition === link.from.getPageDefinition()) {
            const reference = this.readHidden(page, link.from);
            return reference ? this.getPagesFor(link.to.getPageDefinition()).filter(other => this.readHidden(other, link.to) === reference) : [];
        }

        if (pageDefinition === link.to.getPageDefinition()) {
            const id = this.readHidden(page, link.to);
            return id ? this.getPagesFor(link.from.getPageDefinition()).filter(other => this.readHidden(other, link.from) === id) : [];
        }

        return [];
    }

    public getPageIdForIssue(issue: IRuleIssue): string | undefined {
        const fieldDefinition = issue.section.children.find(child => child.name === issue.field.name) as FieldDefinition<FieldModel<TValueType>> | undefined;
        if (!fieldDefinition) {
            return undefined;
        }

        for (const [page, fields] of this.getFields(fieldDefinition)) {
            if (fields.some(field => field.id === issue.field.id)) {
                return page.id;
            }
        }

        return undefined;
    }

    public getPages(): Array<PageModel> {
        const pages: Array<PageModel> = [];

        this.getChildDefinitions().forEach(definition => {
            this.get<PageCollection>(definition).pages.forEach(page => {
                pages.push(page);
            });
        });

        return pages;
    }

    /** Answers an empty array for a missing page collection, so a rule on a page the form lacks is skipped. */
    public getPagesFor(pageDefinition: PageDefinition): Array<PageModel> {
        // `get` throws for an unregistered definition, so check ownership rather than letting that escape.
        if (!this.getChildDefinitions().includes(pageDefinition)) {
            return [];
        }

        return this.get<PageCollection>(pageDefinition).getPages<PageModel>();
    }

    /** The kinds of personal information the form's boxes are tagged with, each once and in order; none for a form that tags nothing. */
    public getPersonalInformationKinds(): ReadonlyArray<PersonalInformationKind> {
        const kinds = this.getChildDefinitions()
            .flatMap(page => page.children.flatMap(section => section.children))
            .flatMap(field => field instanceof FieldDefinition && field.personal ? [field.personal] : []);

        return [...new Set(kinds)].sort();
    }

    /** None, until a form says how one of its people fills another report. */
    public getPrefill(_pageId: string): IReportPrefill | undefined {
        return undefined;
    }

    /** None, until a form says who on it another report can be written for. */
    public getPrefillCandidates(): ReadonlyArray<IPrefillCandidate> {
        return [];
    }

    public getRemovePageBlocker(pageDefinition: PageDefinition, pageId: string): PageChangeBlocker | undefined {
        if (this.getPairedDefinitions(pageDefinition).some(definition => this.isPageSetLocked(definition))) {
            return "locked";
        }

        // the first page of a set stays, so the form always keeps one; a paired page goes with its partner, so the partner's place counts too
        const page = this.get<PageCollection>(pageDefinition).findPageById(pageId);
        const link = this.findPairedLink(pageDefinition);
        const going = page ? [page, ...(link ? this.getLinkedPages(link, page) : [])] : [];

        return going.some(member => this.getPagesFor(member.getDefinition<PageDefinition>()).indexOf(member) === 0) ? "firstPage" : undefined;
    }

    public getReportNumber(): string | undefined {
        return undefined;
    }

    public getReportNumberTerm(): string {
        return "report number";
    }

    public getRuleCollection(): RuleCollection {
        return this.ruleCollection;
    }

    public getUnassignedNumbers(): Array<string> {
        return [...new Set(this.getPages().flatMap(page => page.getUnassignedNumbers()))];
    }

    public hintFields(): this {
        const isNewPage = this.getPages().some(page => !this.hintedPages.has(page.id!));

        // an edit can only move a conditional hint; one always shown changes only with the pages
        if (!isNewPage && this.hintPlan.conditional.length === 0) {
            return this;
        }

        const boxes = this.findConditionalBoxes();
        const hintsFor = (definition: AnyFieldDefinition, field: FieldModel<TValueType>) =>
            [...new Set([...(this.hintPlan.always.get(definition) ?? []), ...(boxes.get(field.id!)?.texts ?? [])])];

        if (!isNewPage && [...boxes.values()].every(box => FormModel.isSameHints(box.field.getHints(), hintsFor(box.definition, box.field)))) {
            return this;
        }

        const hinted = this.mapFields((field, definition) => {
            const hints = hintsFor(definition, field);
            return FormModel.isSameHints(field.getHints(), hints) ? field : field.setHints(hints);
        });

        return withChanges(hinted, { hintedPages: new Set(hinted.getPages().map(page => page.id!)) });
    }

    public incrementRevision(): this {
        return withChanges(this, { revision: (this.revision ?? 0) + 1 });
    }

    public isPageSetLocked(pageDefinition: PageDefinition): boolean {
        return this.lockedPageSets.has(pageDefinition.id);
    }

    public isSectionLocked(sectionDefinition: SectionDefinition): boolean {
        return this.lockedSections.has(sectionDefinition.id);
    }

    public locksAdditionalPages(): boolean {
        return false;
    }

    public lockPageSet(pageDefinition: PageDefinition): this {
        return withChanges(this, { lockedPageSets: new Set([...this.lockedPageSets, pageDefinition.id]) });
    }

    public lockSection(sectionDefinition: AnySectionDefinition): this {
        const closed = this.mapSectionFields(sectionDefinition, field => field.setDisabled("workflow", true));

        return withChanges(closed, { lockedSections: new Set([...this.lockedSections, sectionDefinition.id]) });
    }

    public mapPages<TPage extends PageModel>(pageDefinition: PageDefinition, map: (page: TPage, index: number) => TPage): this {
        return this.replacePages(pageDefinition, this.get<PageCollection>(pageDefinition).getPages<TPage>().map(map));
    }

    public async migrate(data: IReportData): Promise<IMigrationResult> {
        const steps: Array<IFormMigration> = [];
        let migrated = data;

        // a template or preset names no edition, and is taken as the form's own
        while (migrated.version && migrated.version !== this.version) {
            const step = this.migrations.find(candidate => candidate.from === migrated.version);

            if (!step) {
                throw new Error(`"${this.name}" ${this.version} has no step bringing a report from ${migrated.version}.`);
            }

            migrated = await step.migrate(migrated);
            steps.push(step);
        }

        return { data: migrated, from: data.version, steps };
    }

    public numberPages(): this {
        return this;
    }

    public populate(input: IPopulateData<IReportData>): this | Promise<this> {
        // the reports this one was written from and written for travel in its data, mapper or not
        const sourced = input.data.source ? this.setSource(input.data.source) : this;
        const linked = input.data.linkedReports ? sourced.setLinkedReports(input.data.linkedReports) : sourced;

        if (!linked.mapper) {
            return linked;
        }

        // a form's mapper rebuilds the form it is handed, so what comes back is of this form's own class
        const populated = linked.mapper.populate(linked, <IPopulateData<TData>>input) as this | Promise<this>;
        // kept as the locked sections are, so that a later change can tell which fields the host closed
        const remember = (form: this): this => input.readOnlyFields
            ? withChanges(form, { readOnlyFields: mergeReadOnlyFields(this.readOnlyFields, <ReadOnlyFields<TData>>input.readOnlyFields) })
            : form;

        // behaviors first, since one can move a number or a hint's condition; numbered after, so numbers in the data never stick
        const finish = (form: this): this => remember(form).applyBehaviors().numberPages().hintFields();

        return populated instanceof Promise ? populated.then(finish) : finish(populated);
    }

    public redact(kinds: ReadonlyArray<PersonalInformationKind>): this {
        // a flag, never the value, which the behaviors, the audit and the dirty check would each take for an edit; a blank box has nothing to withhold
        return this.mapFields((field, definition) => field.setRedacted(!!definition.personal && kinds.includes(definition.personal) && !field.getIsEmpty()));
    }

    public removePage(index: number, pageDefinition: PageDefinition): this {
        if (this.isPageSetLocked(pageDefinition)) {
            throw new Error(`Pages of ${pageDefinition.name} cannot be removed while they are locked.`);
        }

        const pageCollection = this.get<PageCollection>(pageDefinition);
        if (!pageCollection) {
            throw new Error("A page collection for the specified page definition does not exist.");
        }

        return this.set(pageDefinition, pageCollection.remove(index));
    }

    public setLinkedReports(linkedReports: ReadonlyArray<IReportReference>): this {
        return withChanges(this, { linkedReports });
    }

    public setMode(mode: FormMode): this {
        if (mode === this.mode) {
            return this;
        }

        // the mode is a reason of its own, so a field's lock outlasts it
        const form = this.mapFields(field => field.setDisabled("mode", mode !== "editable"));
        return withChanges(form, { mode });
    }

    public setSource(source: IReportReference): this {
        return withChanges(this, { source });
    }

    public setStatus(status: FormStatus): this {
        return withChanges(this, { status });
    }

    public spreadSharedSections(pageDefinition: PageDefinition): this {
        return this.mapPages<PageModel>(pageDefinition, (page, index) => index === 0 ? page : this.copySharedSections(pageDefinition, page));
    }

    public validate(issueCollection: RuleIssueCollection): this {
        const worst = new Map<IField, IRuleIssue>();

        // an error outranks a warning on the same field
        for (const issue of issueCollection.getIssues()) {
            if (worst.get(issue.field)?.severity !== RuleIssueSeverity.error) {
                worst.set(issue.field, issue);
            }
        }

        // only what the box shows: the rule issue also holds the field it was raised on, which the field shouldn't keep
        return this.mapFields(field => {
            const found = worst.get(field);
            return field.setIssue(found && { message: found.message, severity: found.severity });
        });
    }

    public dispose(): void {
        Entity.clearDefinitionRegistry();
    }

    /** What a status is called where it is shown: "Draft", "In review". */
    public static describeStatus(status: FormStatus): string {
        const words = status.replace(/([A-Z])/g, " $1").toLowerCase();
        return words.charAt(0).toUpperCase() + words.slice(1);
    }

    public static registerDefinition<TDefinition extends Definition>(ctor: EntityConstructor<TDefinition>, definition: Definition): void {
        Entity.registerDefinition(ctor, definition);
    }

    /** Gets the schema for the given entity constructor, walking up to the form definition at the root of its tree. */
    public static getSchema<TSchema extends ISchema>(ctor: Function): TSchema {
        const definition = Entity.resolveDefinition<Definition>(ctor as EntityConstructor<Definition>);
        return Entity.resolveSchema(definition) as TSchema;
    }

    /** Puts the pages back, only where one changed, so a form whose pages are all as they were stays itself. */
    protected replacePages(pageDefinition: PageDefinition, pages: ReadonlyArray<PageModel>): this {
        const collection = this.get<PageCollection>(pageDefinition);
        const replaced = pages.reduce((result, page, index) => page === result.pages[index] ? result : result.replace(index, page), collection);

        return replaced === collection ? this : this.set(pageDefinition, replaced);
    }

    /** Returns the form with each page changed, or the same form when none changed. */
    private changePages(change: ChangePage): this {
        return this.getChildDefinitions().reduce((form, pageDefinition) => {
            const collection = form.get<PageCollection>(pageDefinition);
            const changed = collection.getPages<PageModel>().reduce((pages, page, index) => {
                const next = change(page, pageDefinition);
                return next === page ? pages : pages.replace(index, next);
            }, collection);

            return changed === collection ? form : form.set(pageDefinition, changed);
        }, this);
    }

    /** Every box a conditional hint can go under, by its id, on each page and row its rule is read on, with the texts whose conditions hold. */
    private findConditionalBoxes(): Map<string, IConditionalBox> {
        const boxes = new Map<string, IConditionalBox>();

        for (const { hint, rule } of this.hintPlan.conditional) {
            const rows = rule.getSectionCollection()?.count;

            // every page, even for a shared rule, since each page's copy of the box shows it
            for (const page of this.getPagesFor(rule.getPageDefinition())) {
                const contexts = rows === undefined
                    ? [new RuleContext(this, page)]
                    : Array.from({ length: rows }, (_, index) => new RuleContext(this, page, index));

                for (const context of contexts) {
                    const field = context.getField(hint.field);
                    if (!field?.id) {
                        continue;
                    }

                    const box = boxes.get(field.id) ?? { definition: hint.field, field, texts: [] };
                    boxes.set(field.id, box);

                    if (hint.conditions.every(condition => condition.isSatisfied(context))) {
                        box.texts.push(hint.text);
                    }
                }
            }
        }

        return boxes;
    }

    /** The same page and row on this form, found by the page's id; undefined for a page it doesn't hold. */
    private findContext(context: RuleContext): RuleContext | undefined {
        const page = this.getPagesFor(context.page.getDefinition<PageDefinition>()).find(other => other.id === context.page.id);
        return page && new RuleContext(this, page, context.sectionOrdinal);
    }

    /** The box on each page of its definition, and on each row when its section is a collection. */
    private findContexts(definition: AnyFieldDefinition): Array<RuleContext> {
        const sectionDefinition = definition.getSectionDefinition();
        const rows = sectionDefinition instanceof SectionCollectionDefinition ? sectionDefinition.count : undefined;

        return this.getPagesFor(definition.getPageDefinition()).flatMap(page => rows === undefined
            ? [new RuleContext(this, page)]
            : Array.from({ length: rows }, (_, index) => new RuleContext(this, page, index)));
    }

    /** The paired link the definition is an end of, if any. */
    private findPairedLink(pageDefinition: PageDefinition): IPageLink | undefined {
        return this.pageLinks.find(pageLink => pageLink.isPaired && [pageLink.from.getPageDefinition(), pageLink.to.getPageDefinition()].includes(pageDefinition));
    }

    /** The definition and, when it is in a paired link, its partner, since the two are added and removed together. */
    private getPairedDefinitions(pageDefinition: PageDefinition): Array<PageDefinition> {
        const link = this.findPairedLink(pageDefinition);

        return link ? [link.from.getPageDefinition(), link.to.getPageDefinition()] : [pageDefinition];
    }

    /** Returns the page with the fields of every section the form has locked closed, for a page about to be added. */
    private lockAddedPage(page: PageModel, pageDefinition: PageDefinition): PageModel {
        let locked = page;

        for (const sectionDefinition of pageDefinition.children as Array<AnySectionDefinition>) {
            if (this.lockedSections.has(sectionDefinition.id)) {
                locked = FormModel.mapPageSection(locked, sectionDefinition, field => field.setDisabled("workflow", true));
            }
        }

        return locked;
    }

    /** Returns a new form with every field on every page replaced by the result of the given mapping, which is also handed the field's definition. */
    private mapFields(map: MapField): this {
        let form = this;

        form.getChildDefinitions().forEach(pageDefinition => {
            const pageCollection = form.get<PageCollection>(pageDefinition);

            const pages = pageCollection.getPages<PageModel>().map(page => {
                let updatedPage = page;

                pageDefinition.children.forEach(sectionDefinition => {
                    updatedPage = FormModel.mapPageSection(updatedPage, sectionDefinition as AnySectionDefinition, map);
                });

                return updatedPage;
            });

            form = form.set(pageDefinition, new PageCollection(pages));
        });

        return form;
    }

    /** Returns a new form with every field of the section, on every page, replaced by the result of the given mapping. */
    private mapSectionFields(sectionDefinition: AnySectionDefinition, map: MapField): this {
        const pageDefinition = sectionDefinition.getPageDefinition();
        const pages = this.getPagesFor(pageDefinition).map(page => FormModel.mapPageSection(page, sectionDefinition, map));

        return this.set(pageDefinition, new PageCollection(pages));
    }

    /** Orders the boxes with behaviors, each after every field they watch, and runs them once over the form as it stands. Throws for a cycle, or a behavior that can't say which row or page it means. */
    private planBehaviors(): this {
        const boxes = new Map<AnyFieldDefinition, Array<FieldBehavior>>();

        for (const behavior of this.behaviorCollection.getBehaviors()) {
            behavior.getWatchedFields().forEach(watched => FormModel.checkBehavior(behavior.field, watched));
            boxes.set(behavior.field, [...boxes.get(behavior.field) ?? [], behavior]);
        }

        const behaviorSteps: Array<IBehaviorStep> = [];
        const placed = new Set<AnyFieldDefinition>();
        const visiting: Array<AnyFieldDefinition> = [];

        const place = (definition: AnyFieldDefinition): void => {
            if (placed.has(definition)) {
                return;
            }

            if (visiting.includes(definition)) {
                const cycle = [...visiting.slice(visiting.indexOf(definition)), definition].map(field => field.name).join(" → ");
                throw new Error(`"${this.name}" has fields watching each other: ${cycle}.`);
            }

            const behaviors = boxes.get(definition) ?? [];

            // everything a box watches is placed before it
            visiting.push(definition);
            behaviors.forEach(behavior => behavior.getWatchedFields().forEach(place));
            visiting.pop();

            placed.add(definition);
            if (behaviors.length > 0) {
                behaviorSteps.push({ definition, behaviors });
            }
        };

        boxes.forEach((_, definition) => place(definition));

        return withChanges(this, { behaviorSteps }).applyBehaviors();
    }

    /** Sorts the form's hints and writes them on every box: a field's own first, then its rules' in order. */
    private planHints(): this {
        const always = new Map<AnyFieldDefinition, Array<string>>();
        const conditional: Array<IConditionalHint> = [];
        const add = (definition: AnyFieldDefinition, text: string) => always.set(definition, [...(always.get(definition) ?? []), text]);

        for (const pageDefinition of this.getChildDefinitions()) {
            for (const sectionDefinition of pageDefinition.children as Array<AnySectionDefinition>) {
                for (const fieldDefinition of sectionDefinition.children) {
                    if (fieldDefinition instanceof FieldDefinition && fieldDefinition.hint) {
                        add(fieldDefinition, fieldDefinition.hint);
                    }
                }
            }
        }

        for (const rule of this.ruleCollection.getRules()) {
            for (const hint of rule.getHints()) {
                if (hint.conditions.length > 0) {
                    conditional.push({ hint, rule });
                } else {
                    add(hint.field, hint.text);
                }
            }
        }

        // every page counts as new, so every box is written
        return withChanges(this, { hintedPages: new Set<string>(), hintPlan: { always, conditional } }).hintFields();
    }

    /** The value a page holds in one of its hidden fields; empty when it holds none. */
    private readHidden(page: PageModel, fieldDefinition: FieldDefinition<HiddenFieldModel>): string {
        return page.getFields<HiddenFieldModel>(fieldDefinition)[0]?.getValue() ?? "";
    }

    /** Returns the form with one box replaced on its own page and row, every other page and section left as it was. */
    private replaceField(definition: AnyFieldDefinition, context: RuleContext, field: FieldModel<TValueType>): this {
        const pageDefinition = definition.getPageDefinition();
        const sectionDefinition = definition.getSectionDefinition();

        const pages = this.getPagesFor(pageDefinition).map(page => {
            if (page.id !== context.page.id) {
                return page;
            }

            const value = page.get<SectionModel | SectionCollection<SectionModel>>(sectionDefinition);
            const row = context.sectionOrdinal ?? 0;

            return value instanceof SectionCollection
                ? page.set(sectionDefinition, value.replace(row, value.getSections<SectionModel>()[row].set(definition, field)))
                : page.set(sectionDefinition, value.set(definition, field));
        });

        return this.set(pageDefinition, new PageCollection(pages));
    }

    /** Throws for a behavior watching a field that can't be read on its box's own page and row. */
    private static checkBehavior(box: AnyFieldDefinition, watched: AnyFieldDefinition): void {
        const sectionDefinition = watched.getSectionDefinition();
        const pageDefinition = watched.getPageDefinition();

        if (sectionDefinition instanceof SectionCollectionDefinition && sectionDefinition !== box.getSectionDefinition()) {
            throw new Error(`"${box.name}" can't watch "${watched.name}": a row's field is watched only from its own row.`);
        }

        if (pageDefinition !== box.getPageDefinition() && pageDefinition.isRepeating) {
            throw new Error(`"${box.name}" can't watch "${watched.name}": a field on a page that repeats is watched only from its own page.`);
        }
    }

    /** Whether two lists of hints say the same, in the same order. */
    private static isSameHints(left: ReadonlyArray<string>, right: ReadonlyArray<string>): boolean {
        return left.length === right.length && left.every((text, index) => text === right[index]);
    }

    /** Returns a page's section, or every section of a collection, with each field replaced by the result of the given mapping. */
    private static mapPageSection(page: PageModel, sectionDefinition: AnySectionDefinition, map: MapField): PageModel {
        const value = page.get<SectionModel | SectionCollection<SectionModel>>(sectionDefinition);

        if (value instanceof SectionCollection) {
            const sections = value.getSections<SectionModel>().map(section => FormModel.mapSection(section, sectionDefinition, map));
            return page.set(sectionDefinition, sections.reduce((collection, section, index) => collection.replace(index, section), value));
        }

        return page.set(sectionDefinition, FormModel.mapSection(value, sectionDefinition, map));
    }

    /** Returns a section with each of its fields replaced by the result of the given mapping. */
    private static mapSection(section: SectionModel, sectionDefinition: AnySectionDefinition, map: MapField): SectionModel {
        let mapped = section;

        sectionDefinition.children.forEach(fieldDefinition => {
            if (fieldDefinition instanceof FieldDefinition) {
                mapped = mapped.set(fieldDefinition, map(mapped.get<FieldModel<TValueType>>(fieldDefinition), fieldDefinition));
            }
        });

        return mapped;
    }
}
