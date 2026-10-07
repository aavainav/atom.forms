import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sealJson } from "@common/crypto";
import { ServicesContext } from "@common/react";
import { getAuditController } from "@forms/audit";
import { ControllerManager, FormModel } from "@forms/core";
import type { IModalOptions } from "@forms/core";
import type { IServiceCollection } from "@shrub/core";

import { snapshotQuietPeriod, snapshotSealDelay, useSessionSnapshots } from "../../src/hooks/use-session-snapshots";
import { IModalService } from "../../src/services/modal";
import { INotificationService } from "../../src/services/notification";
import { IReportViewerService } from "../../src/services/report-viewer";
import type { IInitialForm, IReportViewerDataManager, ISessionSnapshot, ISessionSnapshotStore, SnapshotMatch } from "../../src/services/report-viewer";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// plain JSON in place of the cipher, which @common/crypto tests on its own, so these stay about when and what is kept
vi.mock("@common/crypto", () => ({
    openJson: vi.fn(async (text: string) => JSON.parse(text)),
    sealJson: vi.fn(async (value: unknown) => JSON.stringify(value))
}));

const mounted: Array<() => void> = [];

const kept: ISessionSnapshot = { controllers: {}, data: { name: "Stub Form", status: "draft", type: "none", version: "1.0" }, takenAt: 5, version: 1 };
const taken: ISessionSnapshot = { ...kept, takenAt: 9 };
const initialForm = { hasRecord: true } as IInitialForm;

/** Where the harness puts the discard the hook hands back, for a test to call. */
interface IHeld {
    discard?: () => Promise<void>;
}

interface IHarnessProps {
    readonly controllers: ControllerManager;
    readonly dataManager?: Partial<IReportViewerDataManager<any>>;
    readonly held: IHeld;
    readonly onError: (message: string) => void;
}

/** A component whose only job is to call the hook, since no testing library is installed to render a bare hook. */
function Harness({ controllers, dataManager, held, onError }: IHarnessProps): null {
    held.discard = useSessionSnapshots(controllers, initialForm, dataManager as IReportViewerDataManager<any>, onError);
    return null;
}

/** The key a host hands over, which the stand-in cipher never looks inside. */
const key = {} as CryptoKey;

/** A host's store, holding the snapshot given, as the text the stand-in cipher makes of it; it keeps one for ever unless told otherwise. */
function store(held?: ISessionSnapshot, maxAge = Infinity) {
    return {
        maxAge,
        clear: vi.fn(async () => undefined),
        getKey: vi.fn(async () => key),
        read: vi.fn(async () => held && JSON.stringify(held)),
        write: vi.fn(async (_text: string) => undefined)
    } satisfies ISessionSnapshotStore;
}

/** Mounts the hook over a stub form whose dirtiness the test sets, against stub services it can watch. */
function mount(snapshots?: ISessionSnapshotStore, match: SnapshotMatch = "same") {
    let isDirty = false;
    const controllers = new ControllerManager();
    // a form on the real prototype, so it is a form without a cast
    controllers.loadForm(Object.assign(Object.create(FormModel.prototype), { history: [], id: "form-1", mapper: undefined, mode: "editable", name: "Stub Form", status: "draft", version: "1.0", getIsDirty: () => isDirty }));

    const modals: Array<IModalOptions> = [];
    const modalService = { showModal: vi.fn((options: IModalOptions) => { modals.push(options); }) };
    const notificationService = { showNotification: vi.fn() };
    const reportViewerService = { getSnapshotMatch: vi.fn(() => match), resumeSnapshot: vi.fn(async () => undefined), takeSnapshot: vi.fn(() => taken) };
    const registry = new Map<unknown, unknown>([[IModalService, modalService], [INotificationService, notificationService], [IReportViewerService, reportViewerService]]);
    const services = { get: (service: unknown) => registry.get(service) } as IServiceCollection;
    const onError = vi.fn();
    const held: IHeld = {};
    const root = createRoot(document.createElement("div"));

    act(() => root.render(createElement(ServicesContext.Provider, { value: services }, createElement(Harness, { controllers, dataManager: snapshots && { snapshots }, held, onError }))));
    mounted.push(() => act(() => root.unmount()));

    /** Changes something, as an edit does, and lets the time given pass: the quiet period unless said otherwise. */
    const change = async (dirty = true, wait = snapshotQuietPeriod): Promise<void> => {
        isDirty = dirty;
        act(() => controllers.getNavigationController().goTo({ pageId: `page-${Math.random()}` }));
        await act(async () => { vi.advanceTimersByTime(wait); });
    };

    /** Answers the prompt with the action given. */
    const answer = async (title: "Discard" | "Resume"): Promise<void> => {
        await act(async () => { await modals[0].actions!.find(action => action.title === title)!.invoke(); });
    };

    /** Discards the report, as a host does once its user chose to throw their changes away. */
    const discardChanges = async (): Promise<void> => {
        await act(async () => { await held.discard!(); });
    };

    return { answer, change, controllers, discardChanges, modals, notificationService, onError, reportViewerService };
}

/** Lets what the hook started run to completion. */
async function settle(): Promise<void> {
    await act(async () => { await Promise.resolve(); });
}

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    mounted.splice(0).forEach(unmount => unmount());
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
            const { controllers } = mount(snapshots);
            await settle();

            act(() => controllers.getNavigationController().goTo({ pageId: "page-1" }));
            await act(async () => { vi.advanceTimersByTime(snapshotQuietPeriod - 1); });
            expect(snapshots.write).not.toHaveBeenCalled();
        });

        it("writes the snapshot the service takes, after the quiet period", async () => {
            const snapshots = store();
            const { change } = mount(snapshots);
            await settle();

            await change();

            expect(snapshots.write).toHaveBeenCalledWith(JSON.stringify(taken));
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
        it("asks whether to resume, and keeps nothing until it is answered", async () => {
            const snapshots = store(kept);
            const { change, modals } = mount(snapshots);
            await settle();

            await change();

            expect(modals[0]).toEqual(expect.objectContaining({ persistent: true, title: "Resume where you left off?" }));
            expect(snapshots.write).not.toHaveBeenCalled();
            expect(snapshots.clear).not.toHaveBeenCalled();
        });

        it("resumes the report when asked to, and keeps it from then on", async () => {
            const snapshots = store(kept);
            const { answer, change, controllers, reportViewerService } = mount(snapshots);
            await settle();

            await answer("Resume");
            await change();

            expect(reportViewerService.resumeSnapshot).toHaveBeenCalledWith(controllers, kept);
            expect(snapshots.write).toHaveBeenCalledWith(JSON.stringify(taken));
        });

        it("clears what was kept when it is discarded, and tells the audit it was declined", async () => {
            const snapshots = store(kept);
            const { answer, controllers } = mount(snapshots);
            await settle();

            await answer("Discard");

            expect(snapshots.clear).toHaveBeenCalledTimes(1);
            expect(getAuditController(controllers).session.at(-1)).toEqual(expect.objectContaining({ kind: "session-discarded", reason: "declined", takenAt: 5 }));
        });

        it("discards a snapshot that is out of date without asking, and says so", async () => {
            const snapshots = store(kept);
            const { controllers, modals, notificationService } = mount(snapshots, "stale");
            await settle();
            await settle();

            expect(modals).toEqual([]);
            expect(snapshots.clear).toHaveBeenCalledTimes(1);
            expect(notificationService.showNotification).toHaveBeenCalledWith(expect.objectContaining({ message: "Unsaved changes from an earlier session were out of date, and were discarded.", type: "warning" }));
            expect(getAuditController(controllers).session.at(-1)).toEqual(expect.objectContaining({ kind: "session-discarded", reason: "stale" }));
        });

        it("discards a snapshot older than the host keeps them without asking, says so, and tells the audit it expired", async () => {
            vi.setSystemTime(1_000_000);
            const snapshots = store({ ...kept, takenAt: 1_000_000 - 61_000 }, 60_000);
            const { controllers, modals, notificationService } = mount(snapshots);
            await settle();
            await settle();

            expect(modals).toEqual([]);
            expect(snapshots.clear).toHaveBeenCalledTimes(1);
            expect(notificationService.showNotification).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining("had expired"), type: "warning" }));
            expect(getAuditController(controllers).session.at(-1)).toEqual(expect.objectContaining({ kind: "session-discarded", reason: "expired", takenAt: 1_000_000 - 61_000 }));
        });

        it("offers a snapshot still within the age the host keeps them for", async () => {
            vi.setSystemTime(1_000_000);
            const snapshots = store({ ...kept, takenAt: 1_000_000 - 59_000 }, 60_000);
            const { modals } = mount(snapshots);
            await settle();

            expect(modals[0]).toEqual(expect.objectContaining({ title: "Resume where you left off?" }));
        });

        it("discards another report's snapshot as another report's, however old it is", async () => {
            vi.setSystemTime(1_000_000);
            const snapshots = store(kept, 60_000);
            const { notificationService } = mount(snapshots, "other");
            await settle();
            await settle();

            expect(notificationService.showNotification).toHaveBeenCalledWith(expect.objectContaining({ message: "Unsaved changes to another report were discarded." }));
        });

        it("discards another report's snapshot without asking, says so, and records nothing of it", async () => {
            const snapshots = store(kept);
            const { controllers, modals, notificationService } = mount(snapshots, "other");
            await settle();
            await settle();

            expect(modals).toEqual([]);
            expect(snapshots.clear).toHaveBeenCalledTimes(1);
            expect(notificationService.showNotification).toHaveBeenCalledWith(expect.objectContaining({ message: "Unsaved changes to another report were discarded.", type: "warning" }));
            expect(getAuditController(controllers).session.some(record => record.kind === "session-discarded")).toBe(false);
        });

        it("keeps the report once another report's snapshot is cleared", async () => {
            const snapshots = store(kept);
            const { change } = mount(snapshots, "other");
            await settle();
            await settle();

            await change();

            expect(snapshots.write).toHaveBeenCalledWith(JSON.stringify(taken));
        });

        it("says it could not read, and writes nothing over what was kept, when the host cannot give the key", async () => {
            const snapshots = { ...store(kept), getKey: vi.fn(async (): Promise<CryptoKey> => { throw new Error("offline"); }) };
            const { change, modals, onError } = mount(snapshots);
            await settle();

            await change();

            expect(onError).toHaveBeenCalledWith("The report as you left it could not be read.");
            expect(modals).toEqual([]);
            expect(snapshots.write).not.toHaveBeenCalled();
        });

        it("says so when the host cannot read what it kept, and keeps the report from then on", async () => {
            const snapshots = { ...store(), read: vi.fn(async (): Promise<string | undefined> => { throw new Error("offline"); }) };
            const { change, onError } = mount(snapshots);
            await settle();

            await change();

            expect(onError).toHaveBeenCalledWith("The report as you left it could not be read.");
            expect(snapshots.write).toHaveBeenCalledWith(JSON.stringify(taken));
        });
    });
});
