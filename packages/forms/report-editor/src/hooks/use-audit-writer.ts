import { useEffect, useRef } from "react";
import { IControllerManager } from "@forms/core";
import { IAuditController } from "@forms/feature-audit";

import { IReportEditorDataManager } from "../services";

/** Hands the audit records not yet sent to `writeAudit`, one write at a time, the form-closed record included. */
export function useAuditWriter(controllers: IControllerManager, dataManager: IReportEditorDataManager<any> | undefined, onError: (message: string) => void): void {
    // read through refs, so a data manager or handler the host rebuilds on every render does not restart the writer
    const dataManagerRef = useRef(dataManager);
    dataManagerRef.current = dataManager;
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;

    useEffect(() => {
        controllers.attach("audit-writer", () => {
            const audit = controllers.getController<IAuditController>(IAuditController);
            let isStale = false;
            let isWriting = false;
            // how many of the session's records the host has been given
            let written = 0;

            const save = async (): Promise<void> => {
                if (isWriting) {
                    isStale = true;
                    return;
                }

                isWriting = true;

                try {
                    do {
                        isStale = false;

                        const writeAudit = dataManagerRef.current?.writeAudit;
                        const pending = audit.session.slice(written);

                        if (writeAudit && pending.length) {
                            await writeAudit(pending);
                            written += pending.length;
                        }
                    } while (isStale);
                } catch {
                    onErrorRef.current("The audit history could not be saved.");
                } finally {
                    isWriting = false;
                }
            };

            const listener = audit.onChanged(() => void save());

            // whatever was raised before this mounted, such as the form opening
            void save();

            return () => listener.remove();
        });
    }, [controllers]);
}
