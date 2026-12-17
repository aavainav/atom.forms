import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { IEventListener } from "@common/event-emitter";
import { IAuditService } from "@forms/feature-audit";
import {
    IModalService,
    INotificationService,
    IPresetSelectorService,
    IReportEditorComponent,
    IReviewService,
    IThemeService,
    IValidationService,
    IActor,
    ReportEditor
} from "@forms/report-editor";

import { setup } from "../../report-editor-setup";
import EventLog, { EventSource, ILoggedEvent } from "./event-log";
import { logDataManager } from "./log-data-manager";
import { createExampleDataManager } from "../../example-data";

const identity = { name: "S438 Citation", version: "1.0" };
const officer: IActor = { agency: "Planet Express", badgeId: "2999", id: "fry", name: "Philip J. Fry", rank: "Delivery Boy" };

/** The most entries the log keeps, so a long session doesn't grow the page without end. */
const maxEntries = 500;

/** What to do on the form, and the events each brings. */
const suggestions: ReadonlyArray<string> = [
    "Type in a field: the audit's records",
    "Add a violation, or apply a preset: their audit records",
    "Save: the data manager's write calls",
    "Start a new report from a template: read, templates, and a modal",
    "Validate: the issues shown, and a notification",
    "Toggle night mode, open the review or presets panel, add a comment"
];

/** Demonstrates the hooks and events the report editor offers a host, logging each. The controllers' own events wait for host features, which can reach them. */
export default function EventsDemoPage(): React.JSX.Element {
    const auditService = setup.get<IAuditService>(IAuditService);
    const modalService = setup.get<IModalService>(IModalService);
    const notificationService = setup.get<INotificationService>(INotificationService);
    const presetSelectorService = setup.get<IPresetSelectorService>(IPresetSelectorService);
    const reviewService = setup.get<IReviewService>(IReviewService);
    const themeService = setup.get<IThemeService>(IThemeService);
    const validationService = setup.get<IValidationService>(IValidationService);

    const [searchParams, setSearchParams] = useSearchParams();
    const [component, setComponent] = useState<IReportEditorComponent | null>(null);
    const [entries, setEntries] = useState<ReadonlyArray<ILoggedEvent>>([]);
    const [isPaused, setIsPaused] = useState(false);

    // read through refs, so the subscriptions below aren't torn down and set up again whenever these change
    const isPausedRef = useRef(isPaused);
    isPausedRef.current = isPaused;
    const nextId = useRef(0);

    const log = useCallback((source: EventSource, name: string, payload?: unknown, isNoisy = false): void => {
        if (isPausedRef.current) {
            return;
        }

        const entry: ILoggedEvent = { at: new Date(), id: nextId.current++, isNoisy, name, payload, source };
        // some events are raised while the form is rendering, and state set then belongs to the next tick
        queueMicrotask(() => setEntries(current => [entry, ...current].slice(0, maxEntries)));
    }, []);

    const dataManager = useMemo(() => {
        // keeping the history brings the audit and comment writes, and the review panel with them
        const manager = createExampleDataManager(identity, searchParams, setSearchParams, true);
        return manager && logDataManager(manager, (name, payload) => log("Data manager", name, payload));
    }, [log, searchParams]);

    // the services every report editor in the app shares
    useEffect(() => {
        const listeners: Array<IEventListener> = [
            auditService.onRecord(record => log("Service", "IAuditService.onRecord", record)),
            modalService.onShowModal(({ id, options }) => log("Service", "IModalService.onShowModal", { id, title: options.title })),
            modalService.onCloseModal(({ id, options }) => log("Service", "IModalService.onCloseModal", { id, title: options.title })),
            notificationService.onShowNotification(notification => log("Service", "INotificationService.onShowNotification", notification)),
            presetSelectorService.onOpenSelector(() => log("Service", "IPresetSelectorService.onOpenSelector")),
            reviewService.onTogglePanel(() => log("Service", "IReviewService.onTogglePanel")),
            themeService.onThemeChanged(theme => log("Service", "IThemeService.onThemeChanged", theme)),
            validationService.onShowIssues(issues => log("Service", "IValidationService.onShowIssues", issues.map(issue => ({ field: issue.field.name, message: issue.message, severity: issue.severity }))))
        ];

        return () => listeners.forEach(listener => listener.remove());
    }, [auditService, log, modalService, notificationService, presetSelectorService, reviewService, themeService, validationService]);

    // the component handle, once the form has loaded
    useEffect(() => {
        if (!component) {
            return;
        }

        const listeners: Array<IEventListener> = [
            component.onPreferencesChanged(preferences => log("Component", "onPreferencesChanged", preferences))
        ];

        return () => listeners.forEach(listener => listener.remove());
    }, [component, log]);

    return (
        <div className="d-flex align-items-start" style={{ gap: "1rem" }}>
            <div className="flex-grow-1" style={{ minWidth: 0 }}>
                <ReportEditor
                    ref={setComponent}
                    setup={setup}
                    identity={identity}
                    dataManager={dataManager}
                    role="author"
                    settings={{ optionRules: { "report-data": { enabled: true } }, showOptions: true, user: officer }}
                />
            </div>
            <div className="position-sticky" style={{ top: "1rem", width: 420, flexShrink: 0 }}>
                <h6>Try this</h6>
                <ul className="small text-muted ps-3">
                    {suggestions.map(suggestion => <li key={suggestion}>{suggestion}</li>)}
                </ul>
                <EventLog entries={entries} isPaused={isPaused} onClear={() => setEntries([])} onTogglePause={() => setIsPaused(current => !current)} />
            </div>
        </div>
    );
}
