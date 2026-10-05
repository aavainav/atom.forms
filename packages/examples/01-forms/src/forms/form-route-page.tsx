import React, { useEffect, useMemo, useRef } from "react";
import { useBlocker, useLocation, useSearchParams } from "react-router";
import { useService } from "@common/react";
import { IModalService, IReportViewerComponent, ReportViewer } from "@forms/report-viewer";

import { fry } from "../example-actors";
import { createExampleDataManager } from "../example-data";
import { findFormRouteByPath } from "../form-routes";
import { NotFound } from "@forms/workbench";

/** The one route component every catalog form is rendered by; its ref lets `useBlocker` ask whether the form is dirty. */
export default function FormRoutePage(): React.JSX.Element {
    const { pathname } = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();
    const modalService = useService<IModalService>(IModalService);

    const route = findFormRouteByPath(pathname);

    // the manager closes over the query string, can stamp it back, and keeps the audit and comments
    const dataManager = useMemo(() => route && createExampleDataManager(route.identity, searchParams, setSearchParams, true), [route, searchParams]);

    const reportViewerRef = useRef<IReportViewerComponent>(null);

    // only a real route change checks the form's dirty state
    const blocker = useBlocker(({ currentLocation, nextLocation }) =>
        currentLocation.pathname !== nextLocation.pathname && !!reportViewerRef.current?.getIsDirty());

    useEffect(() => {
        if (blocker.state !== "blocked") {
            return;
        }

        const leave = async (): Promise<void> => blocker.proceed?.();
        const stay = async (): Promise<void> => blocker.reset?.();

        if (!reportViewerRef.current?.canSave()) {
            modalService.showConfirmModal({
                title: "Leave this form?",
                message: "Any unsaved changes will be lost.",
                confirmText: "Leave",
                onCancel: stay,
                onConfirm: leave
            });
            return;
        }

        modalService.showSaveChangesModal({
            onCancel: stay,
            onDiscard: leave,
            onSave: async () => {
                await dataManager?.write?.(reportViewerRef.current!.extractData());
                await leave();
            }
        });
        // only a transition into blocked prompts
    }, [blocker.state]);

    if (!route) {
        return <NotFound />;
    }

    // keyed on "Load test data"'s load, so nothing else in the query string remounts it
    return <ReportViewer key={searchParams.get("load") ?? undefined} ref={reportViewerRef} identity={route.identity} dataManager={dataManager} role="author" settings={{ showOptions: true, user: fry }} template={searchParams.get("template") ?? undefined} />;
}
