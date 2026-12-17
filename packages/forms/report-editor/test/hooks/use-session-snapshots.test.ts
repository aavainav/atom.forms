import { act, createElement, StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle, unmountAll } from "@common/testing";
import { sealJson } from "@common/crypto";
import { ServicesContext } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { IModalOptions, INavigationController, ControllerManager } from "@forms/core";
import { IAuditController } from "@forms/feature-audit";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { WorkflowService } from "@forms/workflow";

import { snapshotQuietPeriod, snapshotSealDelay, useSessionSnapshots } from "../../src/hooks/use-session-snapshots";
import { IModalService, ModalService } from "../../src/services/modal";
import { INotificationService, NotificationService } from "../../src/services/notification";
import { IInitialForm, IReportEditorDataManager, IReportEditorService, ISessionSnapshot, ISessionSnapshotStore, ReportEditorService, SnapshotMatch } from "../../src/services/report-editor";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { cryptoKey } from "../fixtures/crypto-key";
import { dataManagerWith } from "../fixtures/data-manager";
import { fakeForm } from "../fixtures/fake-form";

// plain JSON in place of the cipher, which @common/crypto tests on its own, so these stay about when and what is kept
vi.mock("@common/crypto", () => ({
    sealJson: vi.fn(async (value: unknown) => JSON.stringify(value))
}));

const kept: ISessionSnapshot = { controllers: {}, data: { name: "Fake Form", status: "draft", type: "none", version: "1.0" }, takenAt: 5, version: 1 };
const taken: ISessionSnapshot = { ...kept, takenAt: 9 };

/** Where the harness puts the discard the hook hands back, for a test to call. */
interface IHeld {
    discard?: () => Promise<void>;
}

interface IHarnessProps {
    readonly controllers: ControllerManager;
    readonly dataManager?: Partial<IReportEditorDataManager<any>>;
    readonly held: IHeld;
    readonly initialForm: IInitialForm;
    readonly onError: (message: string) => void;
}

/** A component whose only job is to call the hook, since no testing library is installed to render a bare hook. */
function Harness({ controllers, dataManager, held, initialForm, onError }: IHarnessProps): null {
    held.discard = useSessionSnapshots(controllers, initialForm, dataManager && dataManagerWith(dataManager), onError);
    return null;
}

/** The key a host hands over, which the stand-in cipher never looks inside. */
const key = cryptoKey;

/** A host's store; it keeps a snapshot for ever unless told otherwise. What it held as the form loaded comes in on the initial form. */
function store(maxAge = Infinity) {
    return {
        maxAge,
        clear: vi.fn(async () => undefined),
        getKey: vi.fn(async () => key),
        read: vi.fn(async (): Promise<string | undefined> => undefined),
        write: vi.fn(async (_text: string) => undefined)
    } satisfies ISessionSnapshotStore;
}

interface IMountOptions {
    /** Whether it is rendered in StrictMode, which sets effects up twice in development. */
    readonly isStrict?: boolean;
    /** How the service finds the snapshot stands to the report. */
    readonly match?: SnapshotMatch;
    /** What the store held as the form loaded. */
    readonly snapshot?: ISessionSnapshot | "unreadable";
}

/** Mounts the hook over a fake form whose dirtiness the test sets, against real services it can watch. */
function mount(snapshots?: ISessionSnapshotStore, { isStrict = false, match = "same", snapshot }: IMountOptions = {}) {
    let isDirty = false;
    const form = fakeForm({ getIsDirty: () => isDirty });
    const controllers = new ControllerManager();
    controllers.loadForm(form);
    const initialForm: IInitialForm = { catalogItem: fakeCatalogItem(), form, reason: "open", skippedSettings: [], snapshot, Component: () => null };

    const modals: Array<IModalOptions> = [];
    const modalService = new ModalService();
    // the prompts it opens, as the modal manager hears them
    modalService.onShowModal(modal => { modals.push(modal.options); });
    const notificationService = new NotificationService();
    vi.spyOn(notificationService, "showNotification");
    // matching, resuming and taking a snapshot are the service's, tested there; this is about when the hook asks
    const reportEditorService = new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService());
    vi.spyOn(reportEditorService, "getSnapshotMatch").mockReturnValue(match);
    vi.spyOn(reportEditorService, "resumeSnapshot").mockResolvedValue(undefined);
    vi.spyOn(reportEditorService, "takeSnapshot").mockReturnValue(taken);
    const services = createServices(registration => {
        registration.registerInstance(IModalService, modalService);
        registration.registerInstance(INotificationService, notificationService);
        registration.registerInstance(IReportEditorService, reportEditorService);
    });
    const onError = vi.fn();
    const held: IHeld = {};

    const harness = createElement(ServicesContext.Provider, { value: services }, createElement(Harness, { controllers, dataManager: snapshots && { snapshots }, held, initialForm, onError }));
    // StrictMode only sets effects up twice as the outermost element
    mountElement(isStrict ? createElement(StrictMode, undefined, harness) : harness);

    /** Edits the report, as typing in a box does, and lets the time given pass: the quiet period unless said otherwise. */
    const change = async (dirty = true, wait = snapshotQuietPeriod): Promise<void> => {
        isDirty = dirty;
        act(() => controllers.getFormController().setForm(fakeForm({ getIsDirty: () => isDirty })));
        await act(async () => { vi.advanceTimersByTime(wait); });
    };

    /** Moves about the report without editing it, as tabbing through boxes or turning a page does, and lets the quiet period pass. */
    const browse = async (): Promise<void> => {
        act(() => controllers.getController<INavigationController>(INavigationController).goTo({ pageId: `page-${Math.random()}` }));
        await act(async () => { vi.advanceTimersByTime(snapshotQuietPeriod); });
    };

    /** Answers the prompt with the action given. */
    const answer = async (title: "Discard" | "Resume"): Promise<void> => {
        await act(async () => { await modals[0].actions!.find(action => action.title === title)!.invoke(); });
    };

    /** Discards the report, as a host does once its user chose to throw their changes away. */
    const discardChanges = async (): Promise<void> => {
        await act(async () => { await held.discard!(); });
    };

    return { answer, browse, change, controllers, discardChanges, form, modals, notificationService, onError, reportEditorService };
}

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    // taken down while the timers are still fake, ahead of the shared cleanup
    unmountAll();
    vi.useRealTimers();
});

describe("useSessionSnapshots", () => {
    it("does nothing for a host with no store", async () => {
        const { change, modals } = mount();

        await change();

        expect(modals).toEqual([]);
    });

    describe("discarding the report", () => {
        it("clears what was kept, and keeps nothing after", async () => {
            const snapshots = store();
            const { change, discardChanges } = mount(snapshots);
            await settle();
            await change();
            snapshots.write.mockClear();

            await discardChanges();
            await change();

            expect(snapshots.clear).toHaveBeenCalledTimes(1);
            expect(snapshots.write).not.toHaveBeenCalled();
        });

        it("does not let a write already due put the snapshot back", async () => {
            const snapshots = store();
            const { change, discardChanges } = mount(snapshots);
            await settle();
            await change(true, snapshotSealDelay);

            await discardChanges();
            await act(async () => { vi.advanceTimersByTime(snapshotQuietPeriod); });
            window.dispatchEvent(new Event("pagehide"));

            expect(snapshots.write).not.toHaveBeenCalled();
        });

        it("does nothing for a host with no store", async () => {
            const { discardChanges } = mount();

            await expect(discardChanges()).resolves.toBeUndefined();
        });
    });

    describe("keeping the report", () => {
        it("waits out the quiet period before keeping it", async () => {
            const snapshots = store();
            const { change } = mount(snapshots);
            await settle();

            await change(true, snapshotQuietPeriod - 1);
            expect(snapshots.write).not.toHaveBeenCalled();

            await act(async () => { vi.advanceTimersByTime(1); });
            expect(snapshots.write).toHaveBeenCalledTimes(1);
        });

        it("writes the snapshot the service takes, after the quiet period", async () => {
            const snapshots = store();
            const { change } = mount(snapshots);
            await settle();

            await change();

            expect(snapshots.write).toHaveBeenCalledWith(JSON.stringify(taken));
        });

        /** Tabbing through boxes would otherwise write one for every box. */
        it("writes nothing for moving about a report with unsaved changes, only for editing it", async () => {
            const snapshots = store();
            const { browse, change } = mount(snapshots);
            await settle();
            await change();
            snapshots.write.mockClear();

            await browse();
            await browse();

            expect(snapshots.write).not.toHaveBeenCalled();
        });

        /** The report editor sets the form controller's policies as it mounts, which changes the controller but not the form. */
        it("writes nothing for a policy set on the form controller, only for editing the report", async () => {
            const snapshots = store();
            const { change, controllers } = mount(snapshots);
            await settle();
            await change();
            snapshots.write.mockClear();

            act(() => controllers.getFormController().setConfirmDeletePage(async () => true));
            await act(async () => { vi.advanceTimersByTime(snapshotQuietPeriod); });

            expect(snapshots.write).not.toHaveBeenCalled();
        });

        it("keeps nothing while the report holds no unsaved changes", async () => {
            const snapshots = store();
            const { change } = mount(snapshots);
            await settle();

            await change(false);

            expect(snapshots.write).not.toHaveBeenCalled();
            expect(snapshots.clear).not.toHaveBeenCalled();
        });

        it("keeps what is already sealed straight away when the page is put away, without waiting on anything", async () => {
            const snapshots = store();
            const { change } = mount(snapshots);
            await settle();
            await change(true, snapshotSealDelay);
            expect(snapshots.write).not.toHaveBeenCalled();

            // dispatched outside act and without awaiting, as a page going away gives no time for anything async
            window.dispatchEvent(new Event("pagehide"));

            expect(snapshots.write).toHaveBeenCalledTimes(1);
        });

        it("clears what it kept once the report is saved", async () => {
            const snapshots = store();
            const { change } = mount(snapshots);
            await settle();
            await change();

            await change(false);

            expect(snapshots.clear).toHaveBeenCalledTimes(1);
        });

        it("seals what it keeps under the host's key before the host sees it", async () => {
            const snapshots = store();
            const { change } = mount(snapshots);
            await settle();

            await change();

            expect(sealJson).toHaveBeenCalledWith(taken, key);
        });

        it("says so when the host cannot keep it", async () => {
            const snapshots = { ...store(), write: vi.fn(async (): Promise<void> => { throw new Error("full"); }) };
            const { change, onError } = mount(snapshots);
            await settle();

            await change();

            expect(onError).toHaveBeenCalledWith("The report as you left it could not be kept.");
        });
    });

    describe("offering what was kept", () => {
        it("asks whether to resume what the store held as the form loaded, and keeps nothing until it is answered", async () => {
            const snapshots = store();
            const { change, form, modals, reportEditorService } = mount(snapshots, { snapshot: kept });
            await settle();

            await change();

            expect(reportEditorService.getSnapshotMatch).toHaveBeenCalledWith(kept, form, Infinity);
            expect(modals[0]).toEqual(expect.objectContaining({ persistent: true, title: "Resume where you left off?" }));
            expect(snapshots.read).not.toHaveBeenCalled();
            expect(snapshots.write).not.toHaveBeenCalled();
            expect(snapshots.clear).not.toHaveBeenCalled();
        });

        /** The development remount sets the effect up twice; the officer is asked once. */
        it("asks once under StrictMode", async () => {
            const { modals } = mount(store(), { isStrict: true, snapshot: kept });
            await settle();

            expect(modals).toHaveLength(1);
        });

        it("resumes the report when asked to, and keeps it from then on", async () => {
            const snapshots = store();
            const { answer, change, controllers, reportEditorService } = mount(snapshots, { snapshot: kept });
            await settle();

            await answer("Resume");
            await change();

            expect(reportEditorService.resumeSnapshot).toHaveBeenCalledWith(controllers, kept);
            expect(snapshots.write).toHaveBeenCalledWith(JSON.stringify(taken));
        });

        it("clears what was kept when it is discarded, and tells the audit it was declined", async () => {
            const snapshots = store();
            const { answer, controllers } = mount(snapshots, { snapshot: kept });
            await settle();

            await answer("Discard");

            expect(snapshots.clear).toHaveBeenCalledTimes(1);
            expect(controllers.getController<IAuditController>(IAuditController).session.at(-1)).toEqual(expect.objectContaining({ kind: "session-discarded", reason: "declined", takenAt: 5 }));
        });

        /** A new report held its numbers while the officer was asked. */
        it("asks for the numbers the report is waiting for once it is discarded", async () => {
            const { answer, controllers } = mount(store(), { snapshot: kept });
            const fillNumbers = vi.spyOn(controllers.getFormController(), "fillNumbers").mockResolvedValue(true);
            await settle();

            await answer("Discard");

            expect(fillNumbers).toHaveBeenCalledOnce();
        });

        it("discards a snapshot that is out of date without asking, and says so", async () => {
            const snapshots = store();
            const { controllers, modals, notificationService } = mount(snapshots, { match: "stale", snapshot: kept });
            await settle();
            await settle();

            expect(modals).toEqual([]);
            expect(snapshots.clear).toHaveBeenCalledTimes(1);
            expect(notificationService.showNotification).toHaveBeenCalledWith(expect.objectContaining({ message: "Unsaved changes from an earlier session were out of date, and were discarded.", type: "warning" }));
            expect(controllers.getController<IAuditController>(IAuditController).session.at(-1)).toEqual(expect.objectContaining({ kind: "session-discarded", reason: "stale" }));
        });

        it("discards an expired snapshot without asking, says so, and tells the audit it expired", async () => {
            const snapshots = store(60_000);
            const { controllers, modals, notificationService } = mount(snapshots, { match: "expired", snapshot: { ...kept, takenAt: 1_000 } });
            await settle();
            await settle();

            expect(modals).toEqual([]);
            expect(snapshots.clear).toHaveBeenCalledTimes(1);
            expect(notificationService.showNotification).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining("had expired"), type: "warning" }));
            expect(controllers.getController<IAuditController>(IAuditController).session.at(-1)).toEqual(expect.objectContaining({ kind: "session-discarded", reason: "expired", takenAt: 1_000 }));
        });

        it("discards another report's snapshot without asking, says so, and records nothing of it", async () => {
            const snapshots = store();
            const { controllers, modals, notificationService } = mount(snapshots, { match: "other", snapshot: kept });
            await settle();
            await settle();

            expect(modals).toEqual([]);
            expect(snapshots.clear).toHaveBeenCalledTimes(1);
            expect(notificationService.showNotification).toHaveBeenCalledWith(expect.objectContaining({ message: "Unsaved changes to another report were discarded.", type: "warning" }));
            expect(controllers.getController<IAuditController>(IAuditController).session.some(record => record.kind === "session-discarded")).toBe(false);
        });

        it("keeps the report once another report's snapshot is cleared", async () => {
            const snapshots = store();
            const { change } = mount(snapshots, { match: "other", snapshot: kept });
            await settle();
            await settle();

            await change();

            expect(snapshots.write).toHaveBeenCalledWith(JSON.stringify(taken));
        });

        it("says so when what was kept couldn't be read, asks nothing, and keeps the report from then on", async () => {
            const snapshots = store();
            const { change, modals, onError } = mount(snapshots, { snapshot: "unreadable" });
            await settle();

            await change();

            expect(onError).toHaveBeenCalledWith("The report as you left it could not be read.");
            expect(modals).toEqual([]);
            expect(snapshots.write).toHaveBeenCalledWith(JSON.stringify(taken));
        });
    });
});
