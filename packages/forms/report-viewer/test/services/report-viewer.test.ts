import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { IAuditController, AuditRecord } from "@forms/audit";
import { IFormCatalogItem, IFormCatalogService } from "@forms/catalog";
import { withChanges, IActor, ICitationPrefill, ICrash, ICrashReportData, IFormController, IFormMapper, ILayoutController, INavigationController, IOptionValue, IReportData, IReportReference, IWorkflowEntry, IWorkflowStamp, CitationForm, ControllerManager, CrashForm, FindOption, FormDefinition, FormModel, RuleIssueCollection, Schema } from "@forms/core";
import { IReviewComment, IReviewController } from "@forms/review";
import { ValueListService } from "@forms/value-lists";
import { WorkflowService } from "@forms/workflow";

import { IInitialForm, IReportViewerDataManager, IReportViewerOption, IReportViewerOptionContext, ISessionSnapshot, ISessionSnapshotStore, IWriteResult, ReportNotKeptError, ReportViewerService, WriteError } from "../../src/services/report-viewer";
import { cryptoKey } from "../fixtures/crypto-key";
import { fakeForm } from "../fixtures/fake-form";
import { issueSaying } from "../fixtures/validation-issues";
import { WorkflowFakeForm } from "../fixtures/workflow-form";

// plain JSON in place of the cipher, which @common/crypto tests on its own and jsdom can't run
vi.mock("@common/crypto", () => ({
    openJson: vi.fn(async (text: string) => JSON.parse(text))
}));

const noopOption: Pick<IReportViewerOption, "group" | "title" | "Component"> = { group: "report", title: "Fake option", Component: () => null };

function record(name: string): IReportData {
    return { name, status: "draft", type: "none", version: "1.0" };
}

const issuedWorkflow: IWorkflowStamp = {
    history: [{ at: 5, by: { id: "officer-1", name: "Officer One" }, from: "draft", role: "author", to: "issued", transition: "issue" }],
    id: "fake-workflow",
    version: "1"
};

/** A form with no pages, enough for `loadForm`; `mapper` is read off a static slot each test sets. */
class FakeFormModel extends FormModel<IReportData> {
    static mapper: IFormMapper<FakeFormModel, IReportData> | undefined = undefined;
    public readonly mapper: IFormMapper<FakeFormModel, IReportData> | undefined = FakeFormModel.mapper;
    // the catalog item's identity, which a record saved on it carries, so it opens without migrating
    public readonly name: string = "Fake";
    public readonly version: string = "1.0";
}

/** A crash report with no pages, enough for `loadForm` to hand it the citations the host holds. */
class FakeCrashFormModel extends CrashForm<IReportData> {
    public readonly name: string = "Fake Crash";
    public readonly version: string = "1.0";

    public getCrashData(): ICrash { throw new Error("A fake crash report has no crash data."); }
    public setCrashNumber(): this { return this; }
    public setDateOfCrash(): this { return this; }
    public setTimeOfCrash(): this { return this; }
}

/** A citation with no pages, which takes the link back from a prefill and looks its violator's sex up in its own list. */
class FakeCitationFormModel extends CitationForm<IReportData> {
    public readonly name: string = "Fake Citation";
    public readonly sex?: IOptionValue;
    public readonly version: string = "1.0";

    public async applyCitationPrefill(prefill: ICitationPrefill, findOption: FindOption): Promise<this> {
        const sex = prefill.person.sex && await findOption("fake:sex", prefill.person.sex);
        return withChanges(this.setSource(prefill.source), { sex });
    }

    public setDateOfViolation(): this { return this; }
    public setIssuedDate(): this { return this; }
    public setIssuedTime(): this { return this; }
    public setTicketNumber(): this { return this; }
    public setTimeOfViolation(): this { return this; }
}

class FakeSchema extends Schema {
}

// registered once, since Entity.set validates by reference identity
new FormDefinition("fake-form", FakeFormModel, {});
new FormDefinition("fake-crash-form", FakeCrashFormModel, {});
new FormDefinition("fake-citation-form", FakeCitationFormModel, {});

/** Builds a "Fake"@"1.0" catalog item whose `load` resolves FakeFormModel/FakeSchema without touching real files. */
function fakeCatalogItem(): IFormCatalogItem {
    return {
        name: "Fake",
        description: "",
        type: "none",
        version: "1.0",
        load: async () => ({ ctor: FakeFormModel, schema: FakeSchema, component: () => null })
    };
}

/** Builds a "Fake Crash"@"1.0" catalog item whose `load` resolves FakeCrashFormModel. */
function fakeCrashCatalogItem(): IFormCatalogItem {
    return {
        name: "Fake Crash",
        description: "",
        type: "crash",
        version: "1.0",
        load: async () => ({ ctor: FakeCrashFormModel, schema: FakeSchema, component: () => null })
    };
}

/** Builds a "Fake Citation"@"1.0" catalog item whose `load` resolves FakeCitationFormModel. */
function fakeCitationCatalogItem(): IFormCatalogItem {
    return {
        name: "Fake Citation",
        description: "",
        type: "citation",
        version: "1.0",
        load: async () => ({ ctor: FakeCitationFormModel, schema: FakeSchema, component: () => null })
    };
}

/** Wires a spy mapper onto FakeFormModel for the life of one test and returns its `populate` spy. */
function fakeMapper(): ReturnType<typeof vi.fn> {
    const populate = vi.fn(async (form: FakeFormModel) => form);
    FakeFormModel.mapper = { extract: () => record("Fake"), populate };
    return populate;
}

/** A controller manager over a fake form, which is all the audit and review controllers the bundle is gathered from need. */
function fakeControllers(): ControllerManager {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm({ name: "Fake" }));

    return controllers;
}

/** The service resolves the form itself now, so every test needs a catalog to resolve it from. */
function createService(catalogItem: IFormCatalogItem, valueListService: ValueListService = new ValueListService()): ReportViewerService {
    const formCatalogService: IFormCatalogService = {
        catalogItems: new Map(),
        get: async () => ({ ...catalogItem, ...(await catalogItem.load()) }),
        getLatestVersions: async () => new Map([[catalogItem.name, catalogItem]])
    };

    return new ReportViewerService(formCatalogService, valueListService, new WorkflowService());
}

describe("ReportViewerService", () => {
    const catalogItem = fakeCatalogItem();

    beforeEach(() => {
        FakeFormModel.mapper = undefined;
    });

    describe("loadForm", () => {
        describe("the numbers the host gives", () => {
            /** The fake form has no pages, so the form's own `assignNumbers` stands in for one with a box the host numbers. */
            function numbering(assignNumber: IReportViewerDataManager<any>["assignNumber"]) {
                const spy = vi.spyOn(FormModel.prototype, "assignNumbers").mockImplementation(async function (this: FormModel<any>, assign) {
                    await assign({ page: "charge", pageOrdinal: 0 });
                    return this;
                });

                return { dataManager: { assignNumber, read: async () => undefined }, spy };
            }

            it("asks the host for a new report's first numbers, naming the form and the page", async () => {
                const assignNumber = vi.fn(async () => "T-41");
                const { dataManager } = numbering(assignNumber);

                await createService(catalogItem).loadForm({ name: "Fake" }, dataManager, "new");

                expect(assignNumber).toHaveBeenCalledWith({ name: "Fake", version: "1.0" }, { page: "charge", pageOrdinal: 0 });
            });

            /** A saved report brings its numbers with it. */
            it("never numbers a report that was saved before", async () => {
                const { dataManager, spy } = numbering(vi.fn(async () => "T-41"));

                await createService(catalogItem).loadForm({ name: "Fake" }, { ...dataManager, read: async () => ({ data: { ...record("Fake"), id: "record-1", revision: 2 } }) }, "open");

                expect(spy).not.toHaveBeenCalled();
            });

            /** A refresh of a new report reads it with "open", as a template the host hands back does too. */
            it("numbers a report that was never saved, however the host was asked", async () => {
                const { dataManager, spy } = numbering(vi.fn(async () => "T-41"));

                await createService(catalogItem).loadForm({ name: "Fake" }, { ...dataManager, read: async () => ({ data: record("Fake") }) }, "open");

                expect(spy).toHaveBeenCalledOnce();
            });

            /** Its numbers came from a template or a fixture, not from the host's sequence. */
            it("clears any numbers a report that was never saved came with, before numbering it", async () => {
                const order: Array<string> = [];
                const { dataManager, spy } = numbering(vi.fn(async () => "T-41"));
                spy.mockImplementation(async function (this: FormModel<any>) { order.push("assign"); return this; });
                const clear = vi.spyOn(FormModel.prototype, "clearAssignedNumbers").mockImplementation(function (this: FormModel<any>) { order.push("clear"); return this; });

                await createService(catalogItem).loadForm({ name: "Fake" }, dataManager, "new");

                expect(clear).toHaveBeenCalledWith();
                expect(order).toEqual(["clear", "assign"]);
            });

            describe("with the report as the user left it", () => {
                /** A store holding a snapshot of a new Fake report, as the stand-in cipher writes one, or text it can't open. */
                async function keeping(snapshot: Partial<ISessionSnapshot> | "garbled", maxAge = Infinity): Promise<ISessionSnapshotStore> {
                    const text = snapshot === "garbled"
                        ? "not a sealed snapshot"
                        : JSON.stringify({ controllers: {}, data: { ...record("Fake"), revision: 0 }, takenAt: Date.now(), version: 1, ...snapshot });

                    return { maxAge, clear: async () => undefined, getKey: async () => cryptoKey, read: async () => text, write: async () => undefined };
                }

                /** The user is asked first, and Discard asks for the numbers held back. */
                it("holds a new report's numbers while it may be resumed, handing the snapshot on", async () => {
                    const { dataManager, spy } = numbering(vi.fn(async () => "T-41"));

                    const initialForm = await createService(catalogItem).loadForm({ name: "Fake" }, { ...dataManager, snapshots: await keeping({}) }, "new");

                    expect(spy).not.toHaveBeenCalled();
                    expect(initialForm.snapshot).toMatchObject({ version: 1 });
                });

                it("numbers a new report whose snapshot won't be offered", async () => {
                    const { dataManager, spy } = numbering(vi.fn(async () => "T-41"));

                    await createService(catalogItem).loadForm({ name: "Fake" }, { ...dataManager, snapshots: await keeping({ data: { ...record("Other"), revision: 0 } }) }, "new");
                    await createService(catalogItem).loadForm({ name: "Fake" }, { ...dataManager, snapshots: await keeping({ takenAt: 0 }, 1000) }, "new");

                    expect(spy).toHaveBeenCalledTimes(2);
                });

                it("hands on a snapshot it can't open as unreadable, numbering the report", async () => {
                    const { dataManager, spy } = numbering(vi.fn(async () => "T-41"));

                    const initialForm = await createService(catalogItem).loadForm({ name: "Fake" }, { ...dataManager, snapshots: await keeping("garbled") }, "new");

                    expect(initialForm.snapshot).toBe("unreadable");
                    expect(spy).toHaveBeenCalledOnce();
                });
            });
        });

        it("resolves the identified form from the catalog and populates it with what the data manager reads", async () => {
            const populate = fakeMapper();
            const service = createService(catalogItem);

            const initialForm = await service.loadForm({ name: "Fake", version: "1.0" }, { read: async () => ({ data: record("Fake") }) });

            expect(initialForm.catalogItem.name).toBe("Fake");
            expect(populate).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ data: expect.objectContaining({ name: "Fake" }) }));
        });

        it("hands the read's readOnlyFields to the mapper", async () => {
            const populate = fakeMapper();
            const service = createService(catalogItem);

            await service.loadForm({ name: "Fake" }, { read: async () => ({ data: record("Fake"), readOnlyFields: { name: true } }) });

            expect(populate).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ readOnlyFields: { name: true } }));
        });

        it("hands the read's status and workflow history to the mapper", async () => {
            const populate = fakeMapper();
            const service = createService(catalogItem);

            await service.loadForm({ name: "Fake" }, { read: async () => ({ data: record("Fake"), status: "issued", workflow: issuedWorkflow }) });

            expect(populate).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ status: "issued", workflow: issuedWorkflow }));
        });

        it("leaves the form in the status the record was stored with, and with the history it kept", async () => {
            fakeMapper();
            const service = createService(catalogItem);

            const initialForm = await service.loadForm({ name: "Fake" }, { read: async () => ({ data: record("Fake"), status: "issued", workflow: issuedWorkflow }) });

            expect(initialForm.form.status).toBe("issued");
            expect(initialForm.form.history).toEqual(issuedWorkflow.history);
        });

        it("restores the status even when the form carries no mapper to populate", async () => {
            const service = createService(catalogItem);

            const initialForm = await service.loadForm({ name: "Fake" }, { read: async () => ({ data: record("Fake"), status: "inReview" }) });

            expect(initialForm.form.status).toBe("inReview");
        });

        it("keeps the status the form was built with when the read carries none", async () => {
            fakeMapper();
            const service = createService(catalogItem);

            const initialForm = await service.loadForm({ name: "Fake" }, { read: async () => ({ data: record("Fake") }) });

            expect(initialForm.form.status).toBe("draft");
            expect(initialForm.form.history).toEqual([]);
        });

        it("refuses a record stored with a status no form can have", async () => {
            fakeMapper();
            const service = createService(catalogItem);

            // @ts-expect-error a status no form can have, as a record stored by hand might hold
            await expect(service.loadForm({ name: "Fake" }, { read: async () => ({ data: record("Fake"), status: "bogus" }) }))
                .rejects.toThrowError('"bogus" is not a status a form can have.');
        });

        describe("the citations written from a crash report", () => {
            const citation: IReportReference = { id: "citation-1", identity: { name: "Demo Citation", version: "1.0" }, pageId: "person-a", reportNumber: "T-41" };

            it("gives a crash report the citations saved in its data", async () => {
                const service = createService(fakeCrashCatalogItem());
                const data: ICrashReportData = { ...record("Fake Crash"), linkedCitations: [citation], type: "crash" };

                const initialForm = await service.loadForm({ name: "Fake Crash" }, { read: async () => ({ data }) });

                expect(initialForm.form).toBeInstanceOf(CrashForm);
                expect(initialForm.form instanceof CrashForm && initialForm.form.linkedCitations).toEqual([citation]);
            });

            it("gives a crash report none when its data holds none", async () => {
                const service = createService(fakeCrashCatalogItem());

                const initialForm = await service.loadForm({ name: "Fake Crash" }, { read: async () => ({ data: { ...record("Fake Crash"), type: "crash" } }) });

                expect(initialForm.form instanceof CrashForm && initialForm.form.linkedCitations).toEqual([]);
            });
        });

        describe("a citation started from a crash's person", () => {
            const source: IReportReference = { id: "crash-1", identity: { name: "Demo Crash Report", version: "2026-10" }, pageId: "person-a", reportNumber: "DCR-0001" };

            /** Dana, her sex as the crash wrote it. */
            function prefill(sex: IOptionValue): ICitationPrefill {
                return { incident: {}, person: { firstName: "DANA", sex }, source };
            }

            /** Loads the fake citation from the record and prefill given, over a real value list service holding its sex list. */
            async function load(sex: IOptionValue, revision?: number): Promise<FakeCitationFormModel | undefined> {
                const valueLists = new ValueListService();
                valueLists.registerList({ id: "fake:sex", load: async () => [{ value: "1", description: "Female" }, { value: "2", description: "Male" }] });

                const data: IReportData = { ...record("Fake Citation"), id: "citation-1", type: "citation", ...(revision ? { revision } : {}) };
                const { form } = await createService(fakeCitationCatalogItem(), valueLists).loadForm({ name: "Fake Citation" }, { read: async () => ({ data, citationPrefill: prefill(sex) }) });

                return form instanceof FakeCitationFormModel ? form : undefined;
            }

            it("starts a new citation from the prefill, with the link back", async () => {
                expect((await load({ value: "F", description: "FEMALE" }))?.source).toEqual(source);
            });

            it("finds a coded answer by its name first, since forms' lists don't share codes", async () => {
                expect((await load({ value: "F", description: "FEMALE" }))?.sex).toEqual({ value: "1", description: "Female" });
            });

            it("finds a coded answer by its code when its name isn't held", async () => {
                expect((await load({ value: "2", description: "Hombre" }))?.sex).toEqual({ value: "2", description: "Male" });
            });

            it("leaves a coded answer the list doesn't hold blank", async () => {
                expect((await load({ value: "X", description: "Unknown" }))?.sex).toBeUndefined();
            });

            it("leaves a saved citation as it was saved", async () => {
                const form = await load({ value: "F", description: "FEMALE" }, 1);

                expect(form?.source).toBeUndefined();
                expect(form?.sex).toBeUndefined();
            });
        });

        it("builds a form without populating it when there is no data manager", async () => {
            const populate = fakeMapper();
            const service = createService(catalogItem);

            await service.loadForm({ name: "Fake" });

            expect(populate).not.toHaveBeenCalled();
        });

        it("builds a form without populating it when the data manager reads nothing", async () => {
            const populate = fakeMapper();
            const service = createService(catalogItem);

            await service.loadForm({ name: "Fake" }, { read: async () => undefined });

            expect(populate).not.toHaveBeenCalled();
        });

        it("hands the audit history and the comments the data manager read along with the form", async () => {
            const audit: ReadonlyArray<AuditRecord> = [{ at: 1, form: { id: "form-0", name: "Fake", revision: 0, version: "1.0" }, id: "a-1", isDiagnostic: false, kind: "saved", role: "author" }];
            const comments: ReadonlyArray<IReviewComment> = [{ at: 1, author: { id: "9", name: "Lt. Osei" }, id: "c-1", isResolved: false, target: { level: "form" }, text: "Needs a narrative." }];
            const service = createService(catalogItem);

            const initialForm = await service.loadForm({ name: "Fake" }, { read: async () => ({ audit, comments, data: record("Fake") }) });

            expect(initialForm.audit).toBe(audit);
            expect(initialForm.comments).toBe(comments);
        });

        it("has no audit history or comments to hand along when the data manager read none", async () => {
            const service = createService(catalogItem);

            const initialForm = await service.loadForm({ name: "Fake" }, { read: async () => ({ data: record("Fake") }) });

            expect(initialForm.audit).toBeUndefined();
            expect(initialForm.comments).toBeUndefined();
        });

        it("says why the host was asked", async () => {
            const service = createService(catalogItem);

            expect(await service.loadForm({ name: "Fake" }, { read: async () => ({ data: record("Fake") }) })).toMatchObject({ reason: "open" });
            expect(await service.loadForm({ name: "Fake" }, undefined, "new")).toMatchObject({ reason: "new" });
        });

        it("builds a form without populating it when the form carries no mapper", async () => {
            const service = createService(catalogItem);

            const initialForm = await service.loadForm({ name: "Fake" }, { read: async () => ({ data: record("Fake") }) });

            expect(initialForm.form).toBeInstanceOf(FakeFormModel);
        });

        it("gives the data manager the template a new form was asked to start from, and says which it was", async () => {
            const read = vi.fn(async () => ({ data: record("Fake") }));
            const service = createService(catalogItem);

            const initialForm = await service.loadForm({ name: "Fake" }, { read }, "new", "speeding");

            expect(read).toHaveBeenCalledWith("new", "speeding");
            expect(initialForm.template).toBe("speeding");
        });

        it("asks the data manager for no template, and names none, when none was asked for", async () => {
            const read = vi.fn(async () => ({ data: record("Fake") }));
            const service = createService(catalogItem);

            const initialForm = await service.loadForm({ name: "Fake" }, { read }, "new");

            expect(read).toHaveBeenCalledWith("new", undefined);
            expect(initialForm.template).toBeUndefined();
        });

        it("reshapes the form as the variant asked for before the data goes in, and says which it was", async () => {
            const order: Array<string> = [];
            const populate = fakeMapper().mockImplementation(async (form: FakeFormModel) => { order.push("populate"); return form; });
            const applyVariant = vi.spyOn(FakeFormModel.prototype, "applyVariant").mockImplementation(async function (this: FakeFormModel) { order.push("variant"); return this; });
            const service = createService(catalogItem);

            const initialForm = await service.loadForm({ name: "Fake" }, { read: async () => ({ data: record("Fake") }) }, "new", "speeding", "trial");

            expect(applyVariant).toHaveBeenCalledWith("trial");
            expect(populate).toHaveBeenCalled();
            expect(order).toEqual(["variant", "populate"]);
            expect(initialForm.variant).toBe("trial");
        });

        it("leaves the form as it was built when no variant was asked for", async () => {
            const applyVariant = vi.spyOn(FakeFormModel.prototype, "applyVariant");
            const service = createService(catalogItem);

            const initialForm = await service.loadForm({ name: "Fake" }, { read: async () => undefined }, "new");

            expect(applyVariant).not.toHaveBeenCalled();
            expect(initialForm.variant).toBeUndefined();
        });
    });

    describe("getArrival", () => {
        const audit: ReadonlyArray<AuditRecord> = [
            { at: 1, form: { id: "form-0", name: "Fake", revision: 0, version: "1.0" }, id: "a-1", isDiagnostic: false, kind: "saved", role: "author" },
            { at: 2, form: { id: "form-0", name: "Fake", revision: 0, version: "1.0" }, id: "a-2", isDiagnostic: false, kind: "saved", role: "author" }
        ];
        const comments: ReadonlyArray<IReviewComment> = [{ at: 1, author: { id: "9", name: "Lt. Osei" }, id: "c-1", isResolved: false, target: { level: "form" }, text: "Needs a narrative." }];
        const entry: IWorkflowEntry = { at: 5, by: { id: "officer-1", name: "Officer One" }, from: "draft", role: "author", to: "inReview", transition: "submit" };

        /** What the report viewer loads for a form the host had no record for; a test says what else it arrived with. */
        const load = async (service: ReportViewerService): Promise<IInitialForm> => service.loadForm({ name: "Fake" });

        /** The form as one saved before: it has a revision. */
        const saved = (form: IInitialForm["form"]) => Object.assign(form, { revision: 2 });

        it("says the form was loaded, with how much came with the record, when it was saved before", async () => {
            const service = createService(catalogItem);
            const base = await load(service);
            const form = Object.assign(saved(base.form), { history: [entry, entry, entry] });

            expect(service.getArrival({ ...base, audit, comments, form })).toEqual({
                auditRecords: 2,
                comments: 1,
                formId: form.id ?? "",
                kind: "loaded",
                transitions: 3
            });
        });

        it("counts nothing for what did not come with the record", async () => {
            const service = createService(catalogItem);
            const base = await load(service);

            expect(service.getArrival({ ...base, form: saved(base.form) })).toEqual({ auditRecords: 0, comments: 0, formId: base.form.id ?? "", kind: "loaded", transitions: 0 });
        });

        it("says the form was started when it was never saved", async () => {
            const service = createService(catalogItem);
            const base = await load(service);

            expect(service.getArrival(base)).toEqual({ formId: base.form.id ?? "", kind: "started", reason: "open" });
        });

        /** A template, or a new report read again on a refresh, comes with data but was never saved. */
        it("says a new form was started even when the host gave it data to start from", async () => {
            const service = createService(catalogItem);
            const base = await service.loadForm({ name: "Fake" }, { read: async () => ({ data: record("Fake") }) }, "new");

            expect(service.getArrival(base)).toEqual({ formId: base.form.id ?? "", kind: "started", reason: "new" });
        });

        it("names the template a new form was started from", async () => {
            const service = createService(catalogItem);
            const base = await load(service);

            expect(service.getArrival({ ...base, reason: "new", template: "speeding" })).toEqual({ formId: base.form.id ?? "", kind: "started", reason: "new", template: "speeding" });
        });

        it("names the variant a new form was started as, and none when it had none", async () => {
            const service = createService(catalogItem);
            const base = await load(service);

            expect(service.getArrival({ ...base, reason: "new", variant: "trial" })).toEqual({ formId: base.form.id ?? "", kind: "started", reason: "new", variant: "trial" });
            expect(service.getArrival({ ...base, reason: "new" })).not.toHaveProperty("variant");
        });

        it("names no template when the form was not started from one, rather than an empty one", async () => {
            const service = createService(catalogItem);
            const base = await load(service);

            expect(service.getArrival({ ...base, reason: "new" })).not.toHaveProperty("template");
        });

        it("names no template for a form that was loaded, whatever it was asked for", async () => {
            const service = createService(catalogItem);
            const base = await load(service);

            expect(service.getArrival({ ...base, form: saved(base.form), template: "speeding" })).not.toHaveProperty("template");
        });

        it("names no form when the form has no id", async () => {
            const service = createService(catalogItem);
            const base = await load(service);

            expect(service.getArrival({ ...base, form: Object.assign(base.form, { id: undefined }) }).formId).toBe("");
        });
    });

    describe("opening a form", () => {
        const held: AuditRecord = { at: 1, form: { id: "form-0", name: "Fake", revision: 0, version: "1.0" }, id: "old-1", isDiagnostic: false, kind: "saved", role: "author" };
        const comment: IReviewComment = { at: 1, author: { id: "9", name: "Lt. Osei" }, id: "c-1", isResolved: false, target: { level: "form" }, text: "Left over." };

        /** A report in the controllers, as the viewer holds one, and a new one, as loaded, to put in its place. */
        async function open(template?: string) {
            const service = createService(catalogItem);
            const controllers = new ControllerManager();
            controllers.loadForm((await service.loadForm({ name: "Fake" })).form);
            const started = await service.loadForm({ name: "Fake" }, undefined, "new", template);

            return { controllers, loaded: { ...started, audit: [held], comments: [comment] }, service };
        }

        const ids = (controllers: ControllerManager): Array<string> => controllers.getController<IAuditController>(IAuditController).history.map(record => record.id);

        describe("openForm", () => {
            it("puts the form in place of the one the controllers hold", async () => {
                const { controllers, loaded, service } = await open();

                service.openForm(controllers, loaded);

                expect(controllers.getFormController().form).toBe(loaded.form);
            });

            /** A new report starts with nothing the last one left: no issues found, and the wizard at its start. */
            it("clears what the controllers held of the last report", async () => {
                const { controllers, loaded, service } = await open();
                const layout = controllers.getController<ILayoutController>(ILayoutController);
                controllers.getRulesController().validate();
                layout.editInstance("a-page");
                layout.goToRow(2);

                service.openForm(controllers, loaded);

                expect(controllers.getRulesController().checkedAt).toBeUndefined();
                expect([layout.instance, layout.rowIndex]).toEqual([undefined, 0]);
            });

            it("says how it arrived first, so the audit records the old form closing and then the new one starting", async () => {
                const { controllers, loaded, service } = await open();

                service.openForm(controllers, loaded);

                const { session } = controllers.getController<IAuditController>(IAuditController);
                expect(session.map(record => record.kind)).toEqual(["form-opened", "form-closed", "form-started"]);
                expect(session.at(-1)).toMatchObject({ kind: "form-started", reason: "new" });
            });

            it("names the template it was started from", async () => {
                const { controllers, loaded, service } = await open("speeding");

                service.openForm(controllers, loaded);

                expect(controllers.getController<IAuditController>(IAuditController).session.at(-1)).toMatchObject({ kind: "form-started", template: "speeding" });
            });

            it("brings the history the host held for the report with it, in place of the last report's", async () => {
                const { controllers, loaded, service } = await open();
                controllers.getController<IAuditController>(IAuditController).load([{ ...held, id: "last-report" }]);
                controllers.getController<IReviewController>(IReviewController).load([{ ...comment, id: "last-report" }]);

                service.openForm(controllers, loaded);

                expect(controllers.getController<IReviewController>(IReviewController).comments).toEqual([comment]);
                expect(ids(controllers)).toContain("old-1");
                expect(ids(controllers)).not.toContain("last-report");
            });
        });

        describe("restoreHistory", () => {
            it("puts the audit history and the comments the host held into the controllers", async () => {
                const { controllers, loaded, service } = await open();

                service.restoreHistory(controllers, loaded);

                expect(ids(controllers)).toContain("old-1");
                expect(controllers.getController<IReviewController>(IReviewController).comments).toEqual([comment]);
            });

            it("replaces what was held for the last report", async () => {
                const { controllers, loaded, service } = await open();
                controllers.getController<IAuditController>(IAuditController).load([{ ...held, id: "last-report" }]);
                controllers.getController<IReviewController>(IReviewController).load([{ ...comment, id: "last-report" }]);

                service.restoreHistory(controllers, loaded);

                expect(ids(controllers)).not.toContain("last-report");
                expect(controllers.getController<IReviewController>(IReviewController).comments).toEqual([comment]);
            });

            it("leaves the report with no history and no comments when the host held none", async () => {
                const { controllers, loaded, service } = await open();
                controllers.getController<IAuditController>(IAuditController).load([held]);
                controllers.getController<IReviewController>(IReviewController).load([comment]);
                expect(ids(controllers)).toContain("old-1");

                service.restoreHistory(controllers, { ...loaded, audit: undefined, comments: undefined });

                expect(ids(controllers)).not.toContain("old-1");
                expect(controllers.getController<IReviewController>(IReviewController).comments).toEqual([]);
            });

            it("does not touch the form the controllers hold, or say anything of how it arrived", async () => {
                const { controllers, loaded, service } = await open();
                const before = controllers.getFormController().form;

                service.restoreHistory(controllers, loaded);

                expect(controllers.getFormController().form).toBe(before);
                expect(controllers.getController<IAuditController>(IAuditController).session.map(record => record.kind)).toEqual(["form-opened"]);
            });
        });
    });

    describe("keeping a report", () => {
        const officer: IActor = { id: "officer-1", name: "Officer One" };
        const comment: IReviewComment = { at: 1, author: { id: "reviewer-1", name: "Reviewer One" }, id: "c-1", isResolved: false, target: { level: "form" }, text: "Needs a narrative." };
        const held: AuditRecord = { at: 1, form: { id: "form-1", name: "Fake", revision: 0, version: "1.0" }, id: "old-1", isDiagnostic: false, kind: "saved", role: "author" };
        const noIssues = new RuleIssueCollection();
        let name: string;

        /** Edits the report as typing in a box does: what it extracts moves, on a new form, since a form never changes. */
        const type = (controllers: ControllerManager, typed: string): void => {
            name = typed;
            controllers.getFormController().update({ update: form => withChanges(form, {}) });
        };

        beforeEach(() => {
            // what the form extracts moves with `name`, so a test makes the form dirty by typing (`type`)
            name = "Fake";
            WorkflowFakeForm.mapper = { extract: () => record(name), populate: async form => form };
            vi.spyOn(Date, "now").mockReturnValue(1_700_000_000_000);
        });

        afterEach(() => {
            WorkflowFakeForm.mapper = undefined;
        });

        /** A report held by real controllers, with the real audit and review watching it, clean as it opens. */
        async function open(configure: (form: FormModel<any>) => FormModel<any> = form => form) {
            const controllers = new ControllerManager();
            controllers.setRole("author");
            controllers.loadForm(configure(await new WorkflowFakeForm().initialize()).clean());

            return {
                controllers,
                form: (): FormModel<any> => controllers.getFormController().form,
                kinds: (): Array<string> => controllers.getController<IAuditController>(IAuditController).session.map(entry => entry.kind),
                records: () => controllers.getController<IAuditController>(IAuditController).session
            };
        }

        const inReview = (form: FormModel<any>): FormModel<any> => form.setStatus("inReview").setMode("reviewable");
        const rejected = (form: FormModel<any>): FormModel<any> => form.setStatus("rejected");

        /** A host that keeps what it is given, and the spy that says what it was given. */
        function host(write: (data: IReportData) => Promise<IWriteResult | void> = async () => undefined) {
            const spy = vi.fn(write);
            const manager: IReportViewerDataManager<any> = { read: async () => undefined, write: spy };

            return { manager, write: spy };
        }

        /** A host that keeps snapshots too, and the spy that says when the one it kept was cleared. */
        function keeping(write?: (data: IReportData) => Promise<IWriteResult | void>, clear: () => Promise<void> = async () => undefined) {
            const { manager, write: written } = host(write);
            const spy = vi.fn(clear);
            const snapshots: ISessionSnapshotStore = { maxAge: Infinity, clear: spy, getKey: async () => cryptoKey, read: async () => undefined, write: async () => undefined };

            return { clear: spy, manager: { ...manager, snapshots }, write: written };
        }

        describe("a report the host didn't keep", () => {
            const usedNumber: WriteError = { kind: "numbers-in-use", message: "Ticket number T-41 has already been used.", numbers: ["T-41"] };
            const courtClosed: WriteError = { kind: "host", message: "The court is closed that day." };

            it("rejects with every error the host gave, keeping the revision and what the user left, and records the failure", async () => {
                const { controllers, form, kinds } = await open();
                const { clear, manager } = keeping(async () => ({ errors: [courtClosed] }));

                const failure = await createService(catalogItem).save(controllers, manager).catch((error: unknown) => error);

                expect(failure).toBeInstanceOf(ReportNotKeptError);
                expect(failure).toMatchObject({ errors: [courtClosed], message: "The court is closed that day." });
                expect(form().revision ?? 0).toBe(0);
                expect(clear).not.toHaveBeenCalled();
                expect(kinds()).toContain("save-failed");
            });

            it("doesn't make the move", async () => {
                const { controllers, form } = await open();
                const { manager } = host(async () => ({ errors: [courtClosed] }));

                await expect(createService(catalogItem).transition(controllers, "submit", officer, noIssues, manager)).rejects.toBeInstanceOf(ReportNotKeptError);

                expect(form().status).toBe("draft");
            });

            it("clears the numbers in use and asks for fresh ones", async () => {
                const { controllers } = await open();
                const formController = controllers.getFormController();
                const clearAssignedNumbers = vi.spyOn(FormModel.prototype, "clearAssignedNumbers");
                const fillNumbers = vi.spyOn(formController, "fillNumbers").mockResolvedValue(true);
                const { manager } = host(async () => ({ errors: [usedNumber, courtClosed] }));

                await createService(catalogItem).save(controllers, manager).catch(() => undefined);

                expect(clearAssignedNumbers).toHaveBeenCalledWith(["T-41"]);
                expect(fillNumbers.mock.invocationCallOrder.at(-1)).toBeGreaterThan(clearAssignedNumbers.mock.invocationCallOrder.at(-1)!);
            });

            it("replaces nothing for errors of other kinds", async () => {
                const { controllers } = await open();
                const clearAssignedNumbers = vi.spyOn(FormModel.prototype, "clearAssignedNumbers");
                const { manager } = host(async () => ({ errors: [courtClosed] }));

                await createService(catalogItem).save(controllers, manager).catch(() => undefined);

                expect(clearAssignedNumbers).not.toHaveBeenCalled();
            });

            it("answers the same for a host that takes the whole bundle", async () => {
                const { controllers } = await open();
                const writeBundle = vi.fn(async (): Promise<IWriteResult> => ({ errors: [courtClosed] }));

                await expect(createService(catalogItem).save(controllers, { read: async () => undefined, writeBundle })).rejects.toBeInstanceOf(ReportNotKeptError);
            });

            it("counts a write that answers no errors as kept", async () => {
                const { controllers, form } = await open();
                const { manager } = host(async () => ({ errors: [] }));

                await createService(catalogItem).save(controllers, manager);

                expect(form().revision).toBe(1);
            });
        });

        describe("save", () => {
            /** A report waiting for a number asks again; the save goes ahead whatever the host answers. */
            it("asks for any number the report is waiting for before it writes, and saves even when none comes", async () => {
                const { controllers } = await open();
                const { manager, write } = keeping();
                const fillNumbers = vi.spyOn(controllers.getFormController(), "fillNumbers").mockResolvedValue(false);

                await createService(catalogItem).save(controllers, manager);

                expect(fillNumbers.mock.invocationCallOrder[0]).toBeLessThan(write.mock.invocationCallOrder[0]);
            });

            it("clears the report as the user left it, once it is written", async () => {
                const { controllers } = await open();
                const { clear, manager, write } = keeping();

                await createService(catalogItem).save(controllers, manager);

                expect(clear).toHaveBeenCalledTimes(1);
                expect(write.mock.invocationCallOrder[0]).toBeLessThan(clear.mock.invocationCallOrder[0]);
            });

            it("keeps the report as the user left it when the write fails", async () => {
                const { controllers } = await open();
                const { clear, manager } = keeping(async () => { throw new Error("The server is down."); });

                await expect(createService(catalogItem).save(controllers, manager)).rejects.toThrow("The server is down.");

                expect(clear).not.toHaveBeenCalled();
            });

            it("is still saved when what the user left cannot be cleared", async () => {
                const { controllers, kinds } = await open();
                const { manager } = keeping(undefined, async () => { throw new Error("Storage is locked."); });

                await createService(catalogItem).save(controllers, manager);

                expect(kinds()).toEqual(["form-opened", "saved"]);
            });

            it("writes the report a revision on", async () => {
                const { controllers } = await open();
                const { manager, write } = host();

                await createService(catalogItem).save(controllers, manager);

                expect(write).toHaveBeenCalledTimes(1);
                expect(write).toHaveBeenCalledWith(expect.objectContaining({ revision: 1 }));
            });

            it("gives a host that takes the whole bundle the history with the data, and only the bundle", async () => {
                const { controllers } = await open();
                controllers.getController<IAuditController>(IAuditController).load([held]);
                controllers.getController<IReviewController>(IReviewController).load([comment]);
                const write = vi.fn(async () => undefined);
                const writeBundle = vi.fn(async () => undefined);

                await createService(catalogItem).save(controllers, { read: async () => undefined, write, writeBundle });

                expect(writeBundle).toHaveBeenCalledTimes(1);
                expect(writeBundle).toHaveBeenCalledWith(expect.objectContaining({ audit: expect.arrayContaining([held]), comments: [comment], data: expect.objectContaining({ revision: 1 }), version: 1 }));
                expect(write).not.toHaveBeenCalled();
            });

            it("rejects with the host's reason, and records the failure, when a bundle write fails", async () => {
                const { controllers, kinds } = await open();
                const writeBundle = vi.fn(async () => { throw new Error("The server is down."); });

                await expect(createService(catalogItem).save(controllers, { read: async () => undefined, writeBundle })).rejects.toThrow("The server is down.");

                expect(kinds()).toEqual(["form-opened", "save-failed"]);
            });

            it("puts the saved form in the controllers, a revision on and clean", async () => {
                const { controllers, form } = await open();
                type(controllers, "Typed");
                expect(form().getIsDirty()).toBe(true);

                await createService(catalogItem).save(controllers, host().manager);

                expect(form().revision).toBe(1);
                expect(form().getIsDirty()).toBe(false);
            });

            it("records that it saved, under the revision it saved, not the one before", async () => {
                const { controllers, kinds, records } = await open();

                await createService(catalogItem).save(controllers, host().manager);

                expect(kinds()).toEqual(["form-opened", "saved"]);
                expect(records().at(-1)).toMatchObject({ kind: "saved", form: { revision: 1 } });
            });

            it("keeps what was typed while the write was under way, unsaved, at the revision that was written", async () => {
                // what the form extracts follows its status, which a copy of the form carries, so the form written and the form after can differ
                WorkflowFakeForm.mapper = { extract: form => ({ ...record("Fake"), status: form.status }), populate: async form => form };
                const { controllers, form } = await open();
                let finish: (() => void) | undefined;
                const { manager } = host(() => new Promise<void>(resolve => { finish = resolve; }));

                const pending = createService(catalogItem).save(controllers, manager);
                // the numbers are asked for first, so the write starts a moment later
                const finishWrite = await vi.waitUntil(() => finish);
                controllers.getFormController().update({ update: live => live.setStatus("inProgress") });
                finishWrite();
                await pending;

                expect(form().status).toBe("inProgress");
                expect(form().revision).toBe(1);
                expect(form().getIsDirty()).toBe(true);
            });

            it("writes once when asked to save again while a save is under way", async () => {
                const { controllers, form } = await open();
                let finish: (() => void) | undefined;
                const { manager, write } = host(() => new Promise<void>(resolve => { finish = resolve; }));
                const service = createService(catalogItem);

                const first = service.save(controllers, manager);
                const second = service.save(controllers, manager);
                (await vi.waitUntil(() => finish))();
                await Promise.all([first, second]);

                expect(write).toHaveBeenCalledTimes(1);
                expect(form().revision).toBe(1);
            });

            it("rejects with the host's reason, leaving the report as it was and recording only the failure", async () => {
                const { controllers, form, kinds } = await open();
                const before = form();
                const { manager } = host(async () => { throw new Error("The server is down."); });

                await expect(createService(catalogItem).save(controllers, manager)).rejects.toThrow("The server is down.");

                expect(form()).toBe(before);
                expect(kinds()).toEqual(["form-opened", "save-failed"]);
            });

            it("rejects with a reason of its own when the host gives none", async () => {
                const { controllers, kinds } = await open();
                const { manager } = host(() => Promise.reject("offline"));

                await expect(createService(catalogItem).save(controllers, manager)).rejects.toThrow("The report could not be saved.");

                expect(kinds()).toEqual(["form-opened", "save-failed"]);
            });

            it("rejects, and writes and records nothing, when the host cannot write", async () => {
                const { controllers, form, kinds } = await open();
                const before = form();
                const service = createService(catalogItem);

                await expect(service.save(controllers, { read: async () => undefined })).rejects.toThrow("The host cannot keep reports.");
                await expect(service.save(controllers)).rejects.toThrow("The host cannot keep reports.");

                expect(form()).toBe(before);
                expect(kinds()).toEqual(["form-opened"]);
            });
        });

        describe("transition", () => {
            it("saves the report as the transition leaves it, and puts it in the controllers", async () => {
                const { controllers, form } = await open();
                const { manager, write } = host();

                await createService(catalogItem).transition(controllers, "submit", officer, noIssues, manager);

                expect(write).toHaveBeenCalledTimes(1);
                expect(write).toHaveBeenCalledWith(expect.objectContaining({ revision: 1, status: "inReview" }));
                expect(form().status).toBe("inReview");
                expect(form().revision).toBe(1);
            });

            it("clears the report as the user left it when it saves", async () => {
                const { controllers } = await open();
                const { clear, manager } = keeping();

                await createService(catalogItem).transition(controllers, "submit", officer, noIssues, manager);

                expect(clear).toHaveBeenCalledTimes(1);
            });

            it("gives a host that takes the whole bundle the report as the transition leaves it as its data", async () => {
                const { controllers } = await open();
                const writeBundle = vi.fn(async () => undefined);

                await createService(catalogItem).transition(controllers, "submit", officer, noIssues, { read: async () => undefined, writeBundle });

                expect(writeBundle).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ revision: 1, status: "inReview" }) }));
            });

            it("keeps who made it, and when, in the history", async () => {
                const { controllers, form } = await open();

                await createService(catalogItem).transition(controllers, "submit", officer, noIssues, host().manager);

                expect(form().history).toEqual([{ at: 1_700_000_000_000, by: officer, from: "draft", role: "author", to: "inReview", transition: "submit" }]);
            });

            it("leaves the form clean, since what it holds is what was saved", async () => {
                const { controllers, form } = await open();
                type(controllers, "Typed");
                expect(form().getIsDirty()).toBe(true);

                await createService(catalogItem).transition(controllers, "submit", officer, noIssues, host().manager);

                expect(form().getIsDirty()).toBe(false);
            });

            it("records the transition, and then the save that kept it, under the revision it saved", async () => {
                const { controllers, kinds, records } = await open();

                await createService(catalogItem).transition(controllers, "submit", officer, noIssues, host().manager);

                expect(kinds()).toEqual(["form-opened", "workflow-transition", "saved"]);
                expect(records().at(-1)).toMatchObject({ kind: "saved", form: { revision: 1 } });
            });

            it("counts the comments the review holds, for a transition that needs one open", async () => {
                const { controllers, form } = await open(inReview);
                controllers.getController<IReviewController>(IReviewController).load([comment]);

                await createService(catalogItem).transition(controllers, "reject", officer, noIssues, host().manager);

                expect(form().status).toBe("rejected");
            });

            it("rejects, and saves and records nothing, when it needs a comment open and none is", async () => {
                const { controllers, form, kinds } = await open(inReview);
                const { manager, write } = host();

                await expect(createService(catalogItem).transition(controllers, "reject", officer, noIssues, manager)).rejects.toThrow('"reject" needs at least one open comment.');

                expect(write).not.toHaveBeenCalled();
                expect(form().status).toBe("inReview");
                expect(kinds()).toEqual(["form-opened"]);
            });

            it("rejects a resubmission while a comment is open, and allows it once it is resolved", async () => {
                const { controllers, form } = await open(rejected);
                const { manager, write } = host();
                const service = createService(catalogItem);
                controllers.getController<IReviewController>(IReviewController).load([comment]);

                await expect(service.transition(controllers, "submit", officer, noIssues, manager)).rejects.toThrow('"submit" cannot be made while a comment is open.');
                expect(write).not.toHaveBeenCalled();
                expect(form().status).toBe("rejected");

                controllers.getController<IReviewController>(IReviewController).load([{ ...comment, isResolved: true }]);
                await service.transition(controllers, "submit", officer, noIssues, manager);

                expect(form().status).toBe("inReview");
            });

            it("rejects, and saves nothing, while what validation found holds an error", async () => {
                const { controllers, form } = await open();
                const { manager, write } = host();
                const issues = new RuleIssueCollection([issueSaying("Bad.")]);

                await expect(createService(catalogItem).transition(controllers, "submit", officer, issues, manager)).rejects.toThrow('"submit" cannot be made while the form has validation errors.');

                expect(write).not.toHaveBeenCalled();
                expect(form().status).toBe("draft");
            });

            it("rejects with the host's reason, leaving the report as it was and recording only the failure, when the save fails", async () => {
                const { controllers, form, kinds } = await open();
                const before = form();
                const { manager } = host(async () => { throw new Error("The server is down."); });

                await expect(createService(catalogItem).transition(controllers, "submit", officer, noIssues, manager)).rejects.toThrow("The server is down.");

                expect(form()).toBe(before);
                expect(form().history).toEqual([]);
                expect(kinds()).toEqual(["form-opened", "save-failed"]);
            });

            it("applies it in memory, without writing or recording a save, when there is no host to write to", async () => {
                const { controllers, form, kinds } = await open();

                await createService(catalogItem).transition(controllers, "submit", officer, noIssues);

                expect(form().status).toBe("inReview");
                expect(form().revision ?? 0).toBe(0);
                expect(kinds()).toEqual(["form-opened", "workflow-transition"]);
            });

            it("is refused, writing nothing of its own, while a save is under way", async () => {
                const { controllers, form } = await open();
                let finish: (() => void) | undefined;
                const { manager, write } = host(() => new Promise<void>(resolve => { finish = resolve; }));
                const service = createService(catalogItem);

                const saving = service.save(controllers, manager);
                await expect(service.transition(controllers, "submit", officer, noIssues, manager)).rejects.toThrow("The report is still being saved");
                (await vi.waitUntil(() => finish))();
                await saving;

                expect(write).toHaveBeenCalledTimes(1);
                expect(form().status).toBe("draft");
            });
        });
    });

    describe("canExtractData", () => {
        it("is true once the form carries a mapper", () => {
            fakeMapper();
            const service = createService(catalogItem);

            expect(service.canExtractData(new FakeFormModel())).toBe(true);
        });

        it("is false without a mapper", () => {
            const service = createService(catalogItem);

            expect(service.canExtractData(new FakeFormModel())).toBe(false);
        });
    });

    describe("canSaveForm", () => {
        it("is true with both a mapper and a data manager that writes", () => {
            fakeMapper();
            const service = createService(catalogItem);

            expect(service.canSaveForm(new FakeFormModel(), { read: async () => undefined, write: async () => { } })).toBe(true);
        });

        it("is false with a mapper but no data manager", () => {
            fakeMapper();
            const service = createService(catalogItem);

            expect(service.canSaveForm(new FakeFormModel())).toBe(false);
        });

        it("is true with a mapper and a data manager that only writes a bundle", () => {
            fakeMapper();
            const service = createService(catalogItem);

            expect(service.canSaveForm(new FakeFormModel(), { read: async () => undefined, writeBundle: async () => { } })).toBe(true);
        });

        it("is false with a data manager that only reads", () => {
            fakeMapper();
            const service = createService(catalogItem);

            expect(service.canSaveForm(new FakeFormModel(), { read: async () => undefined })).toBe(false);
        });
    });

    describe("getBundle", () => {
        it("gathers the form's data, the audit history and the comments into one object", () => {
            const service = createService(catalogItem);
            const controllers = fakeControllers();
            const comment: IReviewComment = { at: 1, author: { id: "9", name: "Lt. Osei" }, id: "c-1", isResolved: false, target: { level: "form" }, text: "Needs a narrative." };
            controllers.getController<IReviewController>(IReviewController).load([comment]);

            const bundle = service.getBundle(new FakeFormModel(), controllers);

            expect(bundle.version).toBe(1);
            expect(bundle.data.name).toBe(new FakeFormModel().name);
            expect(bundle.comments).toEqual([comment]);
            expect(bundle.audit.map(entry => entry.kind)).toEqual(["form-opened"]);
            expect(bundle.exportedAt).toBeGreaterThan(0);
        });
    });

    describe("canReview", () => {
        const withComments = { read: async () => undefined, writeComments: async () => { } };

        it("is true for a reviewable form, whether or not the host can keep comments", () => {
            const service = createService(catalogItem);

            expect(service.canReview(new FakeFormModel().setMode("reviewable"))).toBe(true);
            expect(service.canReview(new FakeFormModel().setMode("reviewable"), withComments)).toBe(true);
        });

        it("is true for an editable form only when the host can keep comments for the officer to resolve", () => {
            const service = createService(catalogItem);

            expect(service.canReview(new FakeFormModel())).toBe(false);
            expect(service.canReview(new FakeFormModel(), { read: async () => undefined })).toBe(false);
            expect(service.canReview(new FakeFormModel(), withComments)).toBe(true);
            expect(service.canReview(new FakeFormModel(), { read: async () => undefined, writeBundle: async () => { } })).toBe(true);
        });

        it("is never true for a viewable form", () => {
            const service = createService(catalogItem);

            expect(service.canReview(new FakeFormModel().setMode("viewable"), withComments)).toBe(false);
        });
    });

    describe("registerOption / getOptions", () => {
        // a small stand-in set, registered through the same seam the module uses
        /** The context options are decided in, over a fake form in the given status and of the given type, for the given role. */
        function context(overrides: Partial<IReportViewerOptionContext> = {}, form: Partial<FormModel<any>> = {}): IReportViewerOptionContext {
            return { controllers: fakeControllers(), form: Object.assign(new FakeFormModel(), { status: "draft", type: "crash", ...form }), role: "author", ...overrides };
        }

        it("offers an option with no rules and no canShow unconditionally", () => {
            const service = createService(catalogItem);

            service.registerOption({ id: "always", ...noopOption });

            expect(service.getOptions(context()).map(option => option.id)).toEqual(["always"]);
        });

        it("filters an option by its canShow, in registration order, handing it the context", () => {
            fakeMapper();
            const service = createService(catalogItem);

            service.registerOption({ id: "extract", ...noopOption, canShow: ({ form }) => service.canExtractData(form) });
            service.registerOption({ id: "save", ...noopOption, canShow: ({ dataManager, form }) => service.canSaveForm(form, dataManager) });

            const withoutManager = service.getOptions(context()).map(option => option.id);
            const withManager = service.getOptions(context({ dataManager: { read: async () => undefined, write: async () => { } } })).map(option => option.id);

            expect(withoutManager).toEqual(["extract"]);
            expect(withManager).toEqual(["extract", "save"]);
        });

        describe("rules", () => {
            it.each<[string, IReportViewerOptionContext]>([
                ["a role it is not offered to", context({ role: "viewer" })],
                ["a status it is not offered in", context({}, { status: "issued" })],
                ["a form type it is not offered on", context({}, { type: "citation" })]
            ])("withholds the option from %s", (_, given) => {
                const service = createService(catalogItem);

                service.registerOption({ id: "narrowed", ...noopOption, rules: { formTypes: ["crash"], roles: ["author"], statuses: ["draft"] } });

                expect(service.getOptions(given)).toEqual([]);
                expect(service.getOptions(context()).map(option => option.id)).toEqual(["narrowed"]);
            });

            it("withholds an option that is off until a host turns it on", () => {
                const service = createService(catalogItem);

                service.registerOption({ id: "off", ...noopOption, rules: { enabled: false } });

                expect(service.getOptions(context())).toEqual([]);
                expect(service.getOptions(context(), { off: { enabled: true } }).map(option => option.id)).toEqual(["off"]);
            });

            it("lays a host's rules over the option's own one key at a time, keeping the rest", () => {
                const service = createService(catalogItem);

                service.registerOption({ id: "presets", ...noopOption, rules: { roles: ["author"], statuses: ["draft"] } });
                const widened = { presets: { roles: ["author", "reviewer"] as const } };

                expect(service.isOptionShown("presets", context({ role: "reviewer" }), widened)).toBe(true);
                expect(service.isOptionShown("presets", context({ role: "reviewer" }, { status: "issued" }), widened)).toBe(false);
            });

            it("asks canShow only once the rules allow the option", () => {
                const service = createService(catalogItem);
                const canShow = vi.fn(() => true);

                service.registerOption({ id: "asked", ...noopOption, rules: { roles: ["author"] }, canShow });

                service.getOptions(context({ role: "viewer" }));
                expect(canShow).not.toHaveBeenCalled();

                const given = context();
                service.getOptions(given);
                expect(canShow).toHaveBeenCalledWith(given);
            });

            it("answers that an option never registered is not shown", () => {
                expect(createService(catalogItem).isOptionShown("missing", context())).toBe(false);
            });
        });

        it("decides in the form as it stands and the role the user was given", () => {
            const service = createService(catalogItem);
            const controllers = fakeControllers();
            controllers.setRole("reviewer");

            const given = service.getOptionContext(controllers);

            expect(given.form).toBe(controllers.getFormController().form);
            expect(given.role).toBe("reviewer");
        });

        it("throws when the same id is registered twice", () => {
            const service = createService(catalogItem);

            service.registerOption({ id: "dup", ...noopOption });

            expect(() => service.registerOption({ id: "dup", ...noopOption })).toThrow();
        });
    });

    describe("getOptionDependencies", () => {
        it("depends on the form alone when no option names anything else, since the rules read it", () => {
            const service = createService(catalogItem);

            service.registerOption({ id: "always", ...noopOption });

            expect(service.getOptionDependencies().map(token => token.key)).toEqual([IFormController.key]);
        });

        it("adds what each option depends on, each once", () => {
            const service = createService(catalogItem);

            service.registerOption({ id: "review", ...noopOption, dependencies: [IReviewController] });
            service.registerOption({ id: "comments", ...noopOption, dependencies: [IReviewController, IFormController] });

            expect(service.getOptionDependencies().map(token => token.key)).toEqual([IFormController.key, IReviewController.key]);
        });
    });
});

describe("session snapshots", () => {
    /** What each fake form holds, since a fake form has no fields to hold it. */
    const held = new WeakMap<FakeFormModel, IReportData>();

    /** A mapper keeping each form's data beside it, so a form populated with more reads as dirty. */
    function keepingMapper(): void {
        FakeFormModel.mapper = {
            extract: form => held.get(form) ?? record("Fake"),
            populate: async (form, { data }) => {
                const next = withChanges(form, {});
                held.set(next, data);
                return next;
            }
        };
    }

    /** Loads the fake form from a host that holds a record for it, into a fresh manager. */
    async function open() {
        keepingMapper();
        const service = createService(fakeCatalogItem());
        const initialForm = await service.loadForm({ name: "Fake" }, { read: async () => ({ data: record("Fake") }) });
        const controllers = new ControllerManager();
        controllers.loadForm(initialForm.form);

        return { controllers, initialForm, service };
    }

    afterEach(() => {
        FakeFormModel.mapper = undefined;
    });

    describe("getSnapshotMatch", () => {
        /** A snapshot taken of the given form, as it stands. */
        function taken(form: FormModel<any>, data: Partial<IReportData> = {}): ISessionSnapshot {
            return { controllers: {}, data: { ...form.extractData(), ...data }, takenAt: 1, version: 1 };
        }

        /** A loaded form, of the given record and revision: a new report has none. */
        function loaded(id: string, revision: number): FormModel<any> {
            return new FakeFormModel({ id, revision });
        }

        /** How a snapshot stands to the form, for a host that keeps one for ever. */
        const match = (snapshot: ISessionSnapshot, form: FormModel<any>) => createService(fakeCatalogItem()).getSnapshotMatch(snapshot, form, Infinity);

        it("matches a snapshot of the same record, from the revision loaded", () => {
            const form = loaded("record-1", 2);

            expect(match(taken(form), form)).toBe("same");
        });

        /** As a refresh of a new report the officer had begun brings it back. */
        it("matches a new report's snapshot, whose id is new every load", () => {
            const form = loaded("new-id", 0);

            expect(match(taken(form, { id: "old-id" }), form)).toBe("same");
        });

        it("finds a snapshot of the same record from an earlier revision stale, since someone saved it since", () => {
            const form = loaded("record-1", 2);

            expect(match(taken(form, { revision: 1 }), form)).toBe("stale");
        });

        it("finds a snapshot kept longer than the host keeps one expired", () => {
            const form = loaded("record-1", 2);

            expect(createService(fakeCatalogItem()).getSnapshotMatch(taken(form), form, 0)).toBe("expired");
        });

        it.each<[string, Partial<IReportData>]>([
            ["another form", { name: "Other" }],
            ["another version of the form", { version: "2.0" }],
            ["another record", { id: "record-2" }],
            ["a new report", { revision: undefined }]
        ])("finds a snapshot of %s to be another report's", (_, data) => {
            const form = loaded("record-1", 2);

            expect(match(taken(form, data), form)).toBe("other");
        });

        it("finds a record's snapshot to be another report's when a new report is loaded", () => {
            const form = loaded("new-id", 0);

            expect(match(taken(form, { id: "record-1", revision: 3 }), form)).toBe("other");
        });
    });

    describe("takeSnapshot", () => {
        it("takes the data, the variant and what the controllers keep, by name rather than id", async () => {
            const { controllers, service } = await open();
            const comment: IReviewComment = { at: 1, author: { id: "9", name: "Lt. Osei" }, id: "c-1", isResolved: false, target: { level: "form" }, text: "Needs a narrative." };
            controllers.getController<IReviewController>(IReviewController).load([comment]);
            controllers.getController<INavigationController>(INavigationController).setActivePage("page-id", { page: "citation", pageOrdinal: 1 });

            const snapshot = service.takeSnapshot(controllers, "not-a-field");

            expect(snapshot).toEqual(expect.objectContaining({ data: controllers.getFormController().form.extractData(), focus: undefined, variant: undefined, version: 1 }));
            expect(snapshot.controllers.review).toEqual([comment]);
            expect(snapshot.controllers.navigation).toEqual({ page: "citation", pageOrdinal: 1 });
        });
    });

    describe("resumeSnapshot", () => {
        it("lays the data over the loaded record in one change, leaving the report dirty", async () => {
            const { controllers, service } = await open();
            const data = { ...record("Fake"), notes: "Typed before the tab closed." };

            await service.resumeSnapshot(controllers, { controllers: {}, data, takenAt: 5, version: 1 });

            const form = controllers.getFormController().form;
            expect(form.extractData()).toEqual(expect.objectContaining({ notes: "Typed before the tab closed." }));
            expect(form.getIsDirty()).toBe(true);
        });

        it("tells the audit the session was resumed, naming the fields it changed", async () => {
            const { controllers, service } = await open();

            await service.resumeSnapshot(controllers, { controllers: {}, data: { ...record("Fake"), notes: "Typed." }, takenAt: 5, version: 1 });

            expect(controllers.getController<IAuditController>(IAuditController).session.at(-1)).toEqual(expect.objectContaining({ fields: ["notes"], kind: "session-restored", takenAt: 5 }));
        });

        it("hands the controllers back what they kept", async () => {
            const { controllers, service } = await open();
            const comment: IReviewComment = { at: 1, author: { id: "9", name: "Lt. Osei" }, id: "c-1", isResolved: false, target: { level: "form" }, text: "Needs a narrative." };

            await service.resumeSnapshot(controllers, { controllers: { review: [comment] }, data: record("Fake"), takenAt: 5, version: 1 });

            expect(controllers.getController<IReviewController>(IReviewController).comments).toEqual([comment]);
        });
    });
});
