import { useEffect } from "react";
import { useService } from "@common/react";
import { IControllerManager } from "@forms/core";

import { getAuditController } from "../controllers";
import { IAuditService } from "../services";

/** Forwards a form's records to the audit service until the manager closes, the form-closed record included. */
export function useAuditRecorder(controllers: IControllerManager): void {
    const auditService = useService<IAuditService>(IAuditService);

    useEffect(() => {
        controllers.attach("audit-recorder", () => {
            const listener = getAuditController(controllers).onRecord(record => auditService.record(record));

            return () => listener.remove();
        });
    }, [auditService, controllers]);
}
