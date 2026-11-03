import React, { useEffect, useMemo, useRef } from "react";
import { useBlocker, useLocation, useNavigate, useSearchParams, BlockerFunction, Location, NavigationType } from "react-router";
import { useService } from "@common/react";
import { IModalService, INotificationService, IReportViewerComponent, ReportViewer } from "@forms/report-viewer";

import { fry } from "../example-actors";
import { createExampleDataManager } from "../example-data";
import { findFormRouteByPath } from "../form-routes";
import { NotFound } from "@forms/workbench";

/** The "Load test data" load a location shows, which keys the viewer. */
function getLoad(location: Location): string | null {
    return new URLSearchParams(location.search).get("load");
}

/** Whether going there leaves the report shown: another route, or Back/Forward to another load of it, which remounts the viewer. */
const isLeaving: BlockerFunction = ({ currentLocation, historyAction, nextLocation }) =>
    currentLocation.pathname !== nextLocation.pathname
    // "Load test data" pushes its own load, and asks nothing
    || (historyAction === NavigationType.Pop && getLoad(currentLocation) !== getLoad(nextLocation));

/** The one route component every catalog form is rendered by; its ref lets `useBlocker` ask whether the form is dirty. */
export default function FormRoutePage(): React.JSX.Element {
    const { pathname } = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const modalService = useService<IModalService>(IModalService);
    const notificationService = useService<INotificationService>(INotificationService);

    const route = findFormRouteByPath(pathname);

    // the manager closes over the query string, can stamp it back, keeps the audit and comments, and opens a citation a crash starts
    const dataManager = useMemo(() => route && createExampleDataManager(route.identity, searchParams, setSearchParams, true, path => navigate(path)), [route, searchParams]);

    const reportViewerRef = useRef<IReportViewerComponent>(null);

    // leaving within the app (a link, Back): our own prompt, through the router's blocker
    const blocker = useBlocker(args => isLeaving(args) && !!reportViewerRef.current?.getIsDirty());

    useEffect(() => {
        if (blocker.state !== "blocked") {
            return;
        }

        const leave = async (): Promise<void> => blocker.proceed?.();
        const stay = async (): Promise<void> => blocker.reset?.();
        // thrown away on purpose, so the viewer forgets the report as it was left before going
        const discard = async (): Promise<void> => {
            await reportViewerRef.current?.discardChanges();
            await leave();
        };

        if (!reportViewerRef.current?.canSave()) {
            modalService.showConfirmModal({
                title: "Leave this form?",
                message: "Any unsaved changes will be lost.",
                confirmText: "Leave",
                onCancel: stay,
                onConfirm: discard
            });
            return;
        }

        modalService.showSaveChangesModal({
            onCancel: stay,
            onDiscard: discard,
            onSave: async () => {
                try {
                    await reportViewerRef.current!.save();
                    await leave();
                } catch (error) {
                    // not saved, so the user stays with their changes
                    notificationService.showNotification({ type: "danger", message: error instanceof Error ? error.message : "The report could not be saved." });
                    await stay();
                }
            }
        });
        // only a transition into blocked prompts
    }, [blocker.state]);

    // leaving the page itself (a reload, a close, a typed address): the router never sees it, so the browser asks, in
    // its own words -- a page cannot show its own prompt as it unloads. The report is kept as it was left either way.
    useEffect(() => {
        const onBeforeUnload = (event: BeforeUnloadEvent): void => {
            if (reportViewerRef.current?.getIsDirty()) {
                event.preventDefault();
            }
        };

        window.addEventListener("beforeunload", onBeforeUnload);
        return () => window.removeEventListener("beforeunload", onBeforeUnload);
    }, []);

    if (!route) {
        return <NotFound />;
    }

    // keyed on "Load test data"'s load, so nothing else in the query string remounts it
    return <ReportViewer 
                key={searchParams.get("load") ?? undefined} 
                ref={reportViewerRef} 
                identity={route.identity} 
                dataManager={dataManager} 
                role="author" 
                settings={{ 
                    layout: searchParams.get("layout") === "wizard" ? "wizard" : "paper", 
                    optionRules: { 
                        "report-data": { 
                            enabled: true 
                        } 
                    }, 
                    showOptions: true,
                    user: fry 
                }} 
                template={searchParams.get("template") ?? undefined} 
            />;
}
