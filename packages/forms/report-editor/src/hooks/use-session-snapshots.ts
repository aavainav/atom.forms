import { useCallback, useEffect, useRef } from "react";
import { sealJson } from "@common/crypto";
import { useService } from "@common/react";
import { IControllerManager, IFormController } from "@forms/core";
import { IAuditController, SessionDiscardReason } from "@forms/feature-audit";
import { IModalService, INotificationService } from "@forms/workbench";

import { IInitialForm, IReportEditorDataManager, IReportEditorService, ISessionSnapshot } from "../services";

/** How long the report must sit still, in milliseconds, before it is kept as the user left it. */
export const snapshotQuietPeriod = 2000;

/** How long the report must sit still, in milliseconds, before it is sealed ready to keep. */
export const snapshotSealDelay = 300;

/** The id of the field with focus, from the control it sits in. */
function getFocusedFieldId(): string | undefined {
    return document.activeElement?.closest("[data-field-id]")?.getAttribute("data-field-id") ?? undefined;
}

/** Offers to resume the report the host kept as the user left it, then keeps it as they go, while it holds unsaved changes. Answers a discard, for a user who threw their changes away. */
export function useSessionSnapshots(controllers: IControllerManager, initialForm: IInitialForm, dataManager: IReportEditorDataManager<any> | undefined, onError: (message: string) => void): () => Promise<void> {
    const modalService = useService<IModalService>(IModalService);
    const notificationService = useService<INotificationService>(INotificationService);
    const reportEditorService = useService<IReportEditorService>(IReportEditorService);

    // read through refs, so a data manager the host rebuilds on every render does not offer the snapshot again
    const dataManagerRef = useRef(dataManager);
    dataManagerRef.current = dataManager;
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;
    // the effect's own discard, reached through a ref so the one handed back stays the same function
    const discardChangesRef = useRef<() => Promise<void>>(async () => undefined);

    useEffect(() => {
        const store = dataManagerRef.current?.snapshots;

        if (!store) {
            return;
        }

        let isCurrent = true;
        // once the user has thrown the report away, nothing more of it is kept
        let isDiscarded = false;
        // nothing is kept until the user has answered, or the fresh, clean form would clear the snapshot being offered
        let isReady = false;
        let isKept = false;
        // the latest snapshot, sealed and waiting to be written
        let sealed: string | undefined;
        let sealing: Promise<void> = Promise.resolve();
        let sealTimer: ReturnType<typeof setTimeout> | undefined;
        let writeTimer: ReturnType<typeof setTimeout> | undefined;

        // sealing is async, and a page going away will not wait for it, so the snapshot is sealed ahead of being written
        const seal = (): void => {
            if (!isReady || isDiscarded) {
                return;
            }

            if (controllers.getFormController().form.getIsDirty()) {
                // taken now, with the focus as it is, then encrypted under the host's key before the host sees it
                const snapshot = reportEditorService.takeSnapshot(controllers, getFocusedFieldId());

                sealing = store.getKey()
                    .then(key => sealJson(snapshot, key))
                    .then(text => { sealed = text; })
                    .catch(() => onErrorRef.current("The report as you left it could not be kept."));
            } else {
                sealed = undefined;

                if (isKept) {
                    // saved, or back to what was loaded: nothing left to resume
                    isKept = false;
                    store.delete().catch(() => onErrorRef.current("The report as you left it could not be cleared."));
                }
            }
        };

        const write = (): void => {
            if (sealed === undefined || isDiscarded) {
                return;
            }

            const text = sealed;
            sealed = undefined;
            isKept = true;
            store.write(text).catch(() => onErrorRef.current("The report as you left it could not be kept."));
        };

        const schedule = (): void => {
            clearTimeout(sealTimer);
            clearTimeout(writeTimer);
            sealTimer = setTimeout(seal, snapshotSealDelay);
            writeTimer = setTimeout(() => void sealing.then(write), snapshotQuietPeriod);
        };

        // only what is already sealed: the page may be gone before anything async finishes
        const onPageHide = (): void => {
            clearTimeout(sealTimer);
            clearTimeout(writeTimer);
            write();
        };

        discardChangesRef.current = async () => {
            // the writer stops first, so a write already due cannot put the snapshot back
            isDiscarded = true;
            clearTimeout(sealTimer);
            clearTimeout(writeTimer);
            sealed = undefined;
            isKept = false;

            await store.delete();
        };

        const discard = async (snapshot: ISessionSnapshot, reason: SessionDiscardReason): Promise<void> => {
            controllers.getController<IAuditController>(IAuditController).recordSessionDiscarded(snapshot.takenAt, reason);
            await store.delete();
        };

        const resume = async (snapshot: ISessionSnapshot): Promise<void> => {
            try {
                await reportEditorService.resumeSnapshot(controllers, snapshot);
                isKept = true;
            } catch {
                onErrorRef.current("The report as you left it could not be resumed.");
            } finally {
                isReady = true;
            }
        };

        // only an edit schedules one: focus, pages and panels change often, and a snapshot is there for unsaved edits;
        // a policy set on the form controller changes it too, but only a different form is an edit
        let scheduledFor = controllers.getFormController().form;
        const changed = controllers.onControllerChanged(({ key }) => {
            const { form } = controllers.getFormController();

            if (key === IFormController.key && form !== scheduledFor) {
                scheduledFor = form;
                schedule();
            }
        });
        
        window.addEventListener("pagehide", onPageHide);

        // read as the form loaded; answered a tick later, so a development remount (StrictMode) asks only once
        Promise.resolve(initialForm.snapshot).then(snapshot => {
            if (!isCurrent) {
                return;
            }

            if (!snapshot) {
                isReady = true;
                return;
            }

            if (snapshot === "unreadable") {
                isReady = true;
                onErrorRef.current("The report as you left it could not be read.");
                return;
            }

            const match = reportEditorService.getSnapshotMatch(snapshot, initialForm.form, store.maxAge);

            // another report's changes are not this report's history, so nothing is recorded
            if (match === "other") {
                notificationService.showNotification({ type: "warning", message: "Unsaved changes to another report were discarded." });
                store.delete()
                    .catch(() => onErrorRef.current("The report as you left it could not be cleared."))
                    .finally(() => { isReady = true; });
                return;
            }

            // kept longer than the host keeps unsaved changes for
            if (match === "expired") {
                notificationService.showNotification({ type: "warning", message: `Unsaved changes from ${new Date(snapshot.takenAt).toLocaleString()} had expired, and were discarded.` });
                discard(snapshot, "expired")
                    .catch(() => onErrorRef.current("The report as you left it could not be cleared."))
                    .finally(() => { isReady = true; });
                return;
            }

            if (match === "stale") {
                notificationService.showNotification({ type: "warning", message: "Unsaved changes from an earlier session were out of date, and were discarded." });
                discard(snapshot, "stale")
                    .catch(() => onErrorRef.current("The report as you left it could not be cleared."))
                    .finally(() => { isReady = true; });
                return;
            }

            // persistent, so the only ways out are the two answers
            modalService.showModal({
                title: "Resume where you left off?",
                content: `You have unsaved changes from ${new Date(snapshot.takenAt).toLocaleString()}.`,
                contentProps: {},
                persistent: true,
                actions: [
                    {
                        title: "Discard",
                        invoke: () => discard(snapshot, "declined")
                            .catch(() => onErrorRef.current("The report as you left it could not be cleared."))
                            // a new report held its numbers for the answer; the banner says if the host can't give them
                            .then(() => void controllers.getFormController().fillNumbers())
                            .finally(() => { isReady = true; })
                            .then(() => ({ result: true }))
                    },
                    {
                        title: "Resume",
                        primary: true,
                        invoke: () => resume(snapshot).then(() => ({ result: true }))
                    }
                ]
            });
        });

        return () => {
            isCurrent = false;
            discardChangesRef.current = async () => undefined;
            clearTimeout(sealTimer);
            clearTimeout(writeTimer);
            changed.remove();
            window.removeEventListener("pagehide", onPageHide);
        };
    }, [controllers, initialForm, modalService, notificationService, reportEditorService]);

    return useCallback(() => discardChangesRef.current(), []);
}
