import { IEvent } from "@common/event-emitter";

import { createController, IController, Controller } from "./controller";
import { IFormActivityEventArgs, FormActivity } from "./controller-activity";
import { RegisterController } from "./controller-registry";

import { FieldModel, TValueType } from "../models/field";
import { AnyFieldDefinition, FieldDefinition } from "../models/field-definition";
import { IFieldLocator, FieldLocator } from "../models/field-locator";
import { FormMode, FormModel, PageChangeBlocker } from "../models/form";
import { HiddenFieldModel } from "../models/hidden-field";
import { AssignNumber, ReleaseNumber } from "../models/numbering";
import { PageCollection } from "../models/page-collection";
import { PageDefinition } from "../models/page-definition";
import { IPagePosition, PageModel } from "../models/page";
import { IPageLink } from "../models/page-link";
import { SectionCollection } from "../models/section-collection";
import { SectionCollectionDefinition } from "../models/section-collection-definition";
import { SectionDefinition } from "../models/section-definition";
import { SectionModel } from "../models/section";

/** Names the form controller. */
export const IFormController = createController<IFormController>("form");

/** Asked before a page is removed, with the pages removed along with it -- a paired page's partner, none for a page that stands alone; resolve false to cancel the removal. */
export type ConfirmPageDelete = (page: PageModel, linked: ReadonlyArray<PageModel>) => Promise<boolean>;

/** Why a page couldn't be added or removed: one of the form's blockers, for whoever says it to put in words. */
export class PageChangeBlockedError extends Error {
    constructor(readonly blocker: PageChangeBlocker, pageDefinition: PageDefinition) {
        super(`A page of ${pageDefinition.name} cannot be changed: ${blocker}.`);
    }
}

/** What a section update needs: how to compute the new section, and optionally why. Method shorthand keeps `update` bivariant, so a subclass binding stays assignable to the SectionModel base. */
export interface ISectionUpdateOptions<TSection extends SectionModel> {
    /** What the update was, for whatever observes the change to record -- core never interprets it itself. */
    readonly reason?: FormActivity;
    /** Computes the new section from its current state. Compute from the argument, not a section captured during render -- that snapshot may already be stale. */
    update(section: TSection): TSection;
}

/** What a page update needs: how to compute the new page, and optionally why. See `ISectionUpdateOptions` for why `update` uses method shorthand. */
export interface IPageUpdateOptions<TPage extends PageModel> {
    /** What the update was, for whatever observes the change to record -- core never interprets it itself. */
    readonly reason?: FormActivity;
    /** Computes the new page from its current state. */
    update(page: TPage): TPage;
}

/** What a form update needs: how to compute the new form, and optionally why. See `ISectionUpdateOptions` for why `update` uses method shorthand. */
export interface IFormUpdateOptions<TForm extends FormModel<any>> {
    /** What the update was, for whatever observes the change to record -- core never interprets it itself. */
    readonly reason?: FormActivity;
    /** Computes the new form from its current state; returning the form unchanged raises nothing. */
    update(form: TForm): TForm;
}

/** Binds a single section within a page, so its values can be read and written without knowing where it sits in the form. */
export interface ISectionBinding<TSection extends SectionModel = SectionModel> {
    /** Raised whenever the form controller changes; find the section again to see whether this one did. */
    readonly onChanged: IEvent<void>;
    readonly sectionDefinition: SectionDefinition<TSection> | SectionCollectionDefinition<TSection>;

    /** The section as it stands, or undefined once its page has been removed. */
    find(): TSection | undefined;
    /** Gets the section as it currently stands on the form. */
    get(): TSection;
    /** Sets a single field's value, saying why when the change is more than an edit. */
    setValue(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, value: TValueType, reason?: FormActivity): void;
    /** Applies a change computed from the section's current state. Compute from the argument, not a section captured during render -- that snapshot may already be stale. */
    update(options: ISectionUpdateOptions<TSection>): void;
}

/** What a section collection update needs: how to compute the new collection, and optionally why. See `ISectionUpdateOptions` for why `update` uses method shorthand. */
export interface ISectionCollectionUpdateOptions<TSection extends SectionModel> {
    /** What the update was, for whatever observes the change to record -- core never interprets it itself. */
    readonly reason?: FormActivity;
    /** Computes the new collection from its current state. */
    update(collection: SectionCollection<TSection>): SectionCollection<TSection>;
}

/** Binds a section collection within a page, so one of its sections can be read and replaced without knowing where the collection sits in the form. */
export interface ISectionCollectionBinding<TSection extends SectionModel = SectionModel> {
    /** Raised whenever the form controller changes; find the collection again to see whether this one did. */
    readonly onChanged: IEvent<void>;
    readonly sectionDefinition: SectionCollectionDefinition<TSection>;

    /** The collection as it stands, or undefined once its page has been removed. */
    find(): SectionCollection<TSection> | undefined;
    /** Gets the collection as it currently stands on the form. */
    get(): SectionCollection<TSection>;
    /** Binds one section within the collection, by its index -- stable, since nothing here ever adds or removes one. */
    getSection(index: number): ISectionBinding<TSection>;
    /** Applies a change computed from the collection's current state. */
    update(options: ISectionCollectionUpdateOptions<TSection>): void;
}

/** Binds a single page instance, identified by its id so it survives other pages being added or removed. */
export interface IPageBinding<TPage extends PageModel = PageModel> {
    /** The mode of the form this page belongs to. */
    readonly mode: FormMode;
    /** Raised whenever the form controller changes; find the page again to see whether this one did. */
    readonly onChanged: IEvent<void>;
    /** The page definition that is used to get the corresponding page model. */
    readonly pageDefinition: PageDefinition<TPage>;
    /** The page instance's id, which is stable for the life of the page unlike its index in the collection. */
    readonly pageId: string;

    /** The page as it stands, or undefined once it has been removed. */
    find(): TPage | undefined;
    /** Gets the page as it currently stands on the form. */
    get(): TPage;
    /** Gets the binding for one of the page's sections. */
    getSection<TSection extends SectionModel>(sectionDefinition: SectionDefinition<TSection>): ISectionBinding<TSection>;
    /** Gets the binding for one of the page's section collections. */
    getSectionCollection<TSection extends SectionModel>(sectionDefinition: SectionCollectionDefinition<TSection>): ISectionCollectionBinding<TSection>;
    /** Whether the section is locked, closing its fields and anything that would write to them: by the form, or as a shared section on a locked page. */
    isSectionLocked(sectionDefinition: SectionDefinition): boolean;
    /** Applies a change computed from the page's current state. */
    update(options: IPageUpdateOptions<TPage>): void;
}

/** Tells the manager about an update that named what it was. */
export type NotifyActivity<TForm extends FormModel<any>> = (args: IFormActivityEventArgs<TForm>) => void;

/** Defines the controller that owns the current form model and is the single path through which every edit is applied. */
export interface IFormController<TForm extends FormModel<any> = FormModel<any>> extends IController {
    /** The form as it currently stands. A new instance replaces it on every edit, after which `onChanged` is raised. */
    readonly form: TForm;
    /** Finds the fields on the form this controller holds, by id or by where they sit. */
    readonly locator: IFieldLocator;

    /** Creates, initializes and appends a page for the given definition, and its partner when a paired link joins it to another, asking the host for the numbers they take; answers the ids of the pages added, the link's first page first. Rejects, adding nothing, for a page that doesn't repeat or one the form blocks adding. A number the host can't give leaves its box blank, and says so. */
    addPage(pageDefinition: PageDefinition): Promise<ReadonlyArray<string>>;
    /** Asks the host for every blank box it numbers, and answers whether the form now holds them all; a box it can't fill stays blank. */
    fillNumbers(): Promise<boolean>;
    /** Gets the binding for a single page instance. */
    getPageBinding<TPage extends PageModel>(pageDefinition: PageDefinition<TPage>, pageId: string): IPageBinding<TPage>;
     /** Removes the identified page after asking the confirm policy, returning true if it was removed, and releasing the numbers the host gave it; false for a page that doesn't repeat, or one the form blocks removing. */
    removePage(pageDefinition: PageDefinition, pageId: string): Promise<boolean>;
    /** Sets how the host is asked for a number; when unset, host-numbered boxes are left empty. */
    setAssignNumber(assign: AssignNumber | undefined): void;
    /** Sets the policy asked before a page is removed; when unset, pages are removed without confirmation. */
    setConfirmDeletePage(confirm: ConfirmPageDelete | undefined): void;
    /** Replaces the form outright. Prefer `update` so the change is computed from the current form rather than a captured one. */
    setForm(form: TForm): void;
    /** Sets who is told when a page holding a host's number is removed; when unset, nobody is. */
    setReleaseNumber(release: ReleaseNumber | undefined): void;
    /** Replaces the form with the result of the update; returning the form unchanged raises nothing. */
    update(options: IFormUpdateOptions<TForm>): void;
}

/** What the form controller holds. */
interface IFormControllerState<TForm extends FormModel<any>> {
    /** The host's policy for dealing a number to a new page, or undefined to leave its boxes blank. */
    readonly assignNumber?: AssignNumber;
    /** The policy asked before a page is removed, or undefined to remove without asking. */
    readonly confirmDeletePage?: ConfirmPageDelete;
    /** The form held, or undefined until one is loaded. */
    readonly form?: TForm;
    /** The host's policy told each number a removed page gave back, or undefined to tell no one. */
    readonly releaseNumber?: ReleaseNumber;
}

class SectionBinding<TSection extends SectionModel> implements ISectionBinding<TSection> {
    constructor(private readonly page: IPageBinding<PageModel>, readonly sectionDefinition: SectionDefinition<TSection>) {
    }

    get onChanged(): IEvent<void> {
        return this.page.onChanged;
    }

    public find(): TSection | undefined {
        return this.page.find()?.get<TSection>(this.sectionDefinition);
    }

    public get(): TSection {
        return this.page.get().get<TSection>(this.sectionDefinition);
    }

    public setValue(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, value: TValueType, reason?: FormActivity): void {
        this.update({ update: section => section.set(fieldDefinition, section.get<FieldModel<TValueType>>(fieldDefinition).setValue(value)), reason });
    }

    public update({ reason, update }: ISectionUpdateOptions<TSection>): void {
        this.page.update({ update: page => page.set(this.sectionDefinition, update(page.get<TSection>(this.sectionDefinition))), reason });
    }
}

/** A shared section closed for a locked page, and the section it was closed from. */
interface IClosedSection<TSection extends SectionModel> {
    readonly from: TSection;
    readonly section: TSection;
}

/** Binds a section that holds the same values on every instance of its page, so a write lands on all of them. */
class SharedSectionBinding<TSection extends SectionModel> implements ISectionBinding<TSection> {
    // kept, so a read answers the same section until the form changes
    private closed?: IClosedSection<TSection>;

    constructor(
        private readonly controller: IFormController,
        private readonly page: IPageBinding<PageModel>,
        readonly sectionDefinition: SectionDefinition<TSection>) {
    }

    get onChanged(): IEvent<void> {
        return this.page.onChanged;
    }

    public find(): TSection | undefined {
        const page = this.page.find();
        return page && this.present(page);
    }

    public get(): TSection {
        // every instance holds the same values, so this page's copy is as good as any and needs no lookup
        return this.present(this.page.get());
    }

    public setValue(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, value: TValueType, reason?: FormActivity): void {
        this.update({ update: section => section.set(fieldDefinition, section.get<FieldModel<TValueType>>(fieldDefinition).setValue(value)), reason });
    }

    public update({ reason, update }: ISectionUpdateOptions<TSection>): void {
        this.controller.update({
            update: form => {
                const pageDefinition = this.page.pageDefinition;
                let pageCollection = form.get<PageCollection>(pageDefinition);

                for (let index = 0; index < pageCollection.pages.length; index++) {
                    const page = pageCollection.pages[index];
                    pageCollection = pageCollection.replace(index, page.set(this.sectionDefinition, update(page.get<TSection>(this.sectionDefinition))));
                }

                return form.set(pageDefinition, pageCollection);
            },
            reason
        });
    }

    /** The section as the page shows it: closed on a locked page, edited on the first page instead. */
    private present(page: PageModel): TSection {
        const section = page.get<TSection>(this.sectionDefinition);

        if (!page.isLocked) {
            return section;
        }

        if (this.closed?.from !== section) {
            const fields = this.sectionDefinition.children.filter((child): child is AnyFieldDefinition => child instanceof FieldDefinition);
            const closed = fields.reduce<TSection>((current, definition) => current.set(definition, current.get<FieldModel<TValueType>>(definition).setDisabled("page", true)), section);
            this.closed = { from: section, section: closed };
        }

        return this.closed.section;
    }
}

/** Binds one section within a section collection, by its index, so it can be read and written like any ordinary section. */
class SectionCollectionItemBinding<TSection extends SectionModel> implements ISectionBinding<TSection> {
    constructor(
        private readonly collection: ISectionCollectionBinding<TSection>,
        private readonly index: number,
        readonly sectionDefinition: SectionCollectionDefinition<TSection>) {
    }

    get onChanged(): IEvent<void> {
        return this.collection.onChanged;
    }

    public find(): TSection | undefined {
        return this.collection.find()?.getSections<TSection>()[this.index];
    }

    public get(): TSection {
        return this.collection.get().getSections<TSection>()[this.index];
    }

    public setValue(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, value: TValueType, reason?: FormActivity): void {
        this.update({ update: section => section.set(fieldDefinition, section.get<FieldModel<TValueType>>(fieldDefinition).setValue(value)), reason });
    }

    public update({ reason, update }: ISectionUpdateOptions<TSection>): void {
        this.collection.update({ update: collection => collection.replace(this.index, update(collection.getSections<TSection>()[this.index])), reason });
    }
}

class SectionCollectionBinding<TSection extends SectionModel> implements ISectionCollectionBinding<TSection> {
    private readonly items: Map<number, ISectionBinding<TSection>> = new Map<number, ISectionBinding<TSection>>();

    constructor(private readonly page: IPageBinding<PageModel>, readonly sectionDefinition: SectionCollectionDefinition<TSection>) {
    }

    get onChanged(): IEvent<void> {
        return this.page.onChanged;
    }

    public find(): SectionCollection<TSection> | undefined {
        return this.page.find()?.get<SectionCollection<TSection>>(this.sectionDefinition);
    }

    public get(): SectionCollection<TSection> {
        return this.page.get().get<SectionCollection<TSection>>(this.sectionDefinition);
    }

    public getSection(index: number): ISectionBinding<TSection> {
        let binding = this.items.get(index);

        if (!binding) {
            binding = new SectionCollectionItemBinding<TSection>(this, index, this.sectionDefinition);
            this.items.set(index, binding);
        }

        return binding;
    }

    public update({ reason, update }: ISectionCollectionUpdateOptions<TSection>): void {
        this.page.update({ update: page => page.set(this.sectionDefinition, update(page.get<SectionCollection<TSection>>(this.sectionDefinition))), reason });
    }
}

class PageBinding<TPage extends PageModel> implements IPageBinding<TPage> {
    private readonly sections: Map<string, ISectionBinding<any>> = new Map<string, ISectionBinding<any>>();
    private readonly sectionCollections: Map<string, ISectionCollectionBinding<any>> = new Map<string, ISectionCollectionBinding<any>>();

    constructor(
        private readonly controller: IFormController,
        readonly pageDefinition: PageDefinition<TPage>,
        readonly pageId: string) {
    }

    get mode(): FormMode {
        return this.controller.form.mode;
    }

    get onChanged(): IEvent<void> {
        return this.controller.onChanged;
    }

    public find(): TPage | undefined {
        return this.controller.form.get<PageCollection>(this.pageDefinition).findPageById<TPage>(this.pageId);
    }

    public get(): TPage {
        const page = this.find();
        if (!page) {
            throw new Error(`Page ${this.pageId} is no longer part of ${this.pageDefinition.name}.`);
        }

        return page;
    }

    public getSection<TSection extends SectionModel>(sectionDefinition: SectionDefinition<TSection>): ISectionBinding<TSection> {
        let binding = this.sections.get(sectionDefinition.id);

        if (!binding) {
            // a shared section binds through its definition, so writes reach every page
            binding = sectionDefinition.isShared
                ? new SharedSectionBinding<TSection>(this.controller, this, sectionDefinition)
                : new SectionBinding<TSection>(this, sectionDefinition);

            this.sections.set(sectionDefinition.id, binding);
        }

        return binding;
    }

    public getSectionCollection<TSection extends SectionModel>(sectionDefinition: SectionCollectionDefinition<TSection>): ISectionCollectionBinding<TSection> {
        let binding = this.sectionCollections.get(sectionDefinition.id);

        if (!binding) {
            binding = new SectionCollectionBinding<TSection>(this, sectionDefinition);
            this.sectionCollections.set(sectionDefinition.id, binding);
        }

        return binding;
    }

    public isSectionLocked(sectionDefinition: SectionDefinition): boolean {
        return this.controller.form.isSectionLocked(sectionDefinition) || (sectionDefinition.isShared && !!this.find()?.isLocked);
    }

    public update({ reason, update }: IPageUpdateOptions<TPage>): void {
        this.controller.update({
            update: form => {
                const pageCollection = form.get<PageCollection>(this.pageDefinition);
                const index = pageCollection.indexOfPage(this.pageId);

                // the page can be removed while a handler is still in flight, such as an async drop; dropping the edit is correct
                if (index < 0) {
                    return form;
                }

                return form.set(this.pageDefinition, pageCollection.replace(index, update(pageCollection.pages[index] as TPage)));
            },
            reason
        });
    }
}

@RegisterController(IFormController)
export class FormController<TForm extends FormModel<any> = FormModel<any>> extends Controller<IFormControllerState<TForm>> implements IFormController<TForm> {
    protected readonly initialState: IFormControllerState<TForm> = {};

    public readonly locator: IFieldLocator = new FieldLocator(() => this.form);

    private readonly bindings: Map<string, IPageBinding<any>> = new Map<string, IPageBinding<any>>();

    private filling?: Promise<boolean>;
    private notify?: NotifyActivity<TForm>;

    get form(): TForm {
        const { form } = this.current;

        if (!form) {
            throw new Error("A form must be loaded before the form controller can be used.");
        }

        return form;
    }

    /** Whether a form has been loaded into the controller yet. */
    get isLoaded(): boolean {
        return !!this.current.form;
    }

    public async addPage(pageDefinition: PageDefinition): Promise<ReadonlyArray<string>> {
        if (!pageDefinition.isRepeating) {
            throw new Error(`A page of ${pageDefinition.name} cannot be added, since it doesn't repeat.`);
        }

        // the buttons are closed already; this holds anything else asking on the officer's behalf to the same answer
        this.throwIfAddBlocked(pageDefinition);

        // initialize must be awaited, since it is what creates the page's sections and registers its dropzones
        const page = await this.numberNewPage(await pageDefinition.createPage().initialize(), pageDefinition);
        const link = this.findPairedLink(pageDefinition);

        if (!link) {
            // the form may have changed while the host was asked
            this.throwIfAddBlockedReleasing(pageDefinition, [[page, pageDefinition]]);
            this.appendPage(pageDefinition, page);
            this.reportUnassignedNumbers([page]);
            return [page.id!];
        }

        // the partner is created as well, and the pointing page given the id of the one it points at
        const isFrom = link.from.getPageDefinition() === pageDefinition;
        const partnerDefinition = (isFrom ? link.to : link.from).getPageDefinition();
        const partner = await this.numberNewPage(await partnerDefinition.createPage().initialize(), partnerDefinition);

        this.throwIfAddBlockedReleasing(pageDefinition, [[page, pageDefinition], [partner, partnerDefinition]]);

        const [from, to] = isFrom ? [page, partner] : [partner, page];
        const id = to.getFields<HiddenFieldModel>(link.to)[0].getValue();

        // a page-added for each: the pointing page, already linked, then the page it points at
        this.appendPage(link.from.getPageDefinition(), this.setHidden(from, link.from, id));
        this.appendPage(link.to.getPageDefinition(), to);
        this.reportUnassignedNumbers([page, partner]);

        return [from.id!, to.id!];
    }

    public fillNumbers(): Promise<boolean> {
        // one at a time, or two numbers would be dealt for the same box
        const filling = this.filling ?? this.dealUnassignedNumbers().finally(() => { this.filling = undefined; });
        this.filling = filling;

        return filling;
    }

    public getPageBinding<TPage extends PageModel>(pageDefinition: PageDefinition<TPage>, pageId: string): IPageBinding<TPage> {
        const key = this.getBindingKey(pageDefinition, pageId);
        let binding = this.bindings.get(key);

        if (!binding) {
            binding = new PageBinding<TPage>(this, pageDefinition, pageId);
            this.bindings.set(key, binding);
        }

        return binding;
    }

    /** Seeds the controller with its form, announced through `onChanged`; later calls are no-ops, so use `setForm` to replace it. */
    public load(form: TForm): void {
        if (!this.current.form) {
            this.setState({ form: this.markLockedPages(form) });
        }
    }

    public async removePage(pageDefinition: PageDefinition, pageId: string): Promise<boolean> {
        const page = this.form.get<PageCollection>(pageDefinition).findPageById(pageId);
        if (!page || !pageDefinition.isRepeating || this.form.getRemovePageBlocker(pageDefinition, pageId)) {
            return false;
        }

        // a paired page goes with its partner
        const link = this.findPairedLink(pageDefinition);
        const linked = link ? this.form.getLinkedPages(link, page) : [];

        const { confirmDeletePage } = this.current;

        if (confirmDeletePage && !await confirmDeletePage(page, linked)) {
            return false;
        }

        // the form may have changed while the confirmation was open: a page already gone is nothing to do, a blocked one says why
        if (!this.form.get<PageCollection>(pageDefinition).findPageById(pageId)) {
            return false;
        }

        const blocker = this.form.getRemovePageBlocker(pageDefinition, pageId);
        if (blocker) {
            throw new PageChangeBlockedError(blocker, pageDefinition);
        }

        // a page-removed for each, each resolved again because the collections may have changed while the confirmation was open
        for (const target of [page, ...linked]) {
            const targetDefinition = target.getDefinition<PageDefinition>();
            const pageOrdinal = this.form.get<PageCollection>(targetDefinition).indexOfPage(target.id!);

            this.update({
                update: form => pageOrdinal < 0 ? form : form.removePage(pageOrdinal, targetDefinition),
                reason: { kind: "page-removed", page: targetDefinition.name, pageOrdinal }
            });

            if (pageOrdinal >= 0) {
                this.releaseNumbers(target, { page: targetDefinition.name, pageOrdinal });
            }

            this.bindings.delete(this.getBindingKey(targetDefinition, target.id!));
        }

        return true;
    }

    public setAssignNumber(assignNumber: AssignNumber | undefined): void {
        this.setState({ assignNumber });
    }

    public setConfirmDeletePage(confirmDeletePage: ConfirmPageDelete | undefined): void {
        this.setState({ confirmDeletePage });
    }

    public setForm(form: TForm): void {
        this.update({ update: () => form });
    }

    public setReleaseNumber(releaseNumber: ReleaseNumber | undefined): void {
        this.setState({ releaseNumber });
    }

    /** Wired by the manager once, right after this controller is created -- not part of the public interface. */
    public setNotifier(notify: NotifyActivity<TForm>): void {
        this.notify = notify;
    }

    public update({ reason, update }: IFormUpdateOptions<TForm>): void {
        const current = this.form;
        // numbered, hinted and locked after every change: an answer can move the numbers after it and a condition's hints, and a page added or removed which pages are additional
        const form = this.markLockedPages(update(current).numberPages().hintFields());

        // the models are immutable, so an update that changed nothing returns the same instance and need not be published
        if (form === current) {
            return;
        }

        // the activity first, so the audit records it ahead of the change it came with
        if (reason) {
            this.notify?.({ activity: reason, form });
        }

        this.setState({ form });
    }

    public dispose(): void {
        this.bindings.clear();
        super.dispose();
    }

    /** Holds only the form, which the next report replaces, and the host's functions. */
    public reset(): void {
    }

    /** Appends one page to its set, raising page-added for it. */
    private appendPage(pageDefinition: PageDefinition, page: PageModel): void {
        const pageOrdinal = this.form.get<PageCollection>(pageDefinition).pages.length;

        this.update({
            update: form => form.addPage(form.copySharedSections(pageDefinition, page), pageDefinition),
            reason: { kind: "page-added", page: pageDefinition.name, pageOrdinal }
        });
    }

    /** Deals the blank boxes onto the form as it is by then, since the officer may type while the host is asked. */
    private async dealUnassignedNumbers(): Promise<boolean> {
        const { assignNumber } = this.current;

        if (assignNumber && this.form.getUnassignedNumbers().length > 0) {
            const numbered = await this.form.assignNumbers(assignNumber);
            this.update({ update: form => form.copyAssignedNumbers(numbered) });
        }

        return this.form.getUnassignedNumbers().length === 0;
    }

    /** The paired link a page definition is one end of, if any. */
    private findPairedLink(pageDefinition: PageDefinition): IPageLink | undefined {
        return this.form.pageLinks.find(link => link.isPaired && [link.from.getPageDefinition(), link.to.getPageDefinition()].includes(pageDefinition));
    }

    private getBindingKey(pageDefinition: PageDefinition<PageModel>, pageId: string): string {
        return `${pageDefinition.id}:${pageId}`;
    }

    /** Where a page of the definition would sit if added now. */
    private getNextPosition(pageDefinition: PageDefinition): IPagePosition {
        return { page: pageDefinition.name, pageOrdinal: this.form.get<PageCollection>(pageDefinition).pages.length };
    }

    /** Returns the form with each set's pages after the first locked, where the form locks additional pages; the same form when none changed. */
    private markLockedPages(form: TForm): TForm {
        // its settings are fixed once the report is built, so a form that doesn't lock never has a page to unlock
        if (!form.locksAdditionalPages()) {
            return form;
        }

        return form.getChildDefinitions().reduce<TForm>((marked, pageDefinition) =>
            marked.mapPages<PageModel>(pageDefinition, (page, index) => page.setIsLocked(index > 0)), form);
    }

    /** Asks the host for the numbers a new page takes, as the next of its definition's pages; the page as it is without a policy. */
    private async numberNewPage<TPage extends PageModel>(page: TPage, pageDefinition: PageDefinition): Promise<TPage> {
        const { assignNumber } = this.current;

        return assignNumber ? page.assignNumbers(assignNumber, this.getNextPosition(pageDefinition).pageOrdinal) : page;
    }

    /** Tells the host each number a removed page held, to void or return as its rules say; reported too, for the audit. */
    private releaseNumbers(page: PageModel, position: IPagePosition): void {
        for (const number of page.getAssignedNumbers()) {
            this.emitActivity({ kind: "number-released", number, ...position });
            void this.current.releaseNumber?.(number, position);
        }
    }

    /** Says when a page went in with a box the host couldn't number. */
    private reportUnassignedNumbers(pages: ReadonlyArray<PageModel>): void {
        if (pages.some(page => page.getUnassignedNumbers().length > 0)) {
            this.manager.reportError("A number could not be assigned to the new page.");
        }
    }

    /** Returns the page with one of its hidden fields set. */
    private setHidden<TPage extends PageModel>(page: TPage, fieldDefinition: FieldDefinition<HiddenFieldModel>, value: string): TPage {
        const sectionDefinition = fieldDefinition.getSectionDefinition();
        const section = page.get<SectionModel>(sectionDefinition);

        return page.set(sectionDefinition, section.set(fieldDefinition, section.get<HiddenFieldModel>(fieldDefinition).setValue(value)));
    }

    /** Rejects with the form's reason when it blocks adding a page of the definition. */
    private throwIfAddBlocked(pageDefinition: PageDefinition): void {
        const blocker = this.form.getAddPageBlocker(pageDefinition);

        if (blocker) {
            throw new PageChangeBlockedError(blocker, pageDefinition);
        }
    }

    /** As `throwIfAddBlocked`, once numbers were asked for: the new pages' numbers go back first, since they won't be used. */
    private throwIfAddBlockedReleasing(pageDefinition: PageDefinition, pages: ReadonlyArray<readonly [PageModel, PageDefinition]>): void {
        if (this.form.getAddPageBlocker(pageDefinition)) {
            for (const [page, definition] of pages) {
                this.releaseNumbers(page, this.getNextPosition(definition));
            }
        }

        this.throwIfAddBlocked(pageDefinition);
    }
}
