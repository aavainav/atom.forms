import { createService, Singleton } from "@shrub/core";

import { IReportEditorDataManager } from "./report-editor";

/** The data manager's stores, each of which a host must name, as `null` when it has none. */
type DataManagerStore = { [TKey in keyof IReportEditorDataManager]-?: null extends IReportEditorDataManager[TKey] ? TKey : never }[keyof IReportEditorDataManager];

export const IHostWarningService = createService<IHostWarningService>("forms-report-editor-host-warning-service");

/** Defines a service that tells a host's developer, in the console, what the host left out that it must say it has none of; never the officer, who can't fix it. */
export interface IHostWarningService {
    /** Warns of each store the data manager leaves out, naming what it is for, once a setup; one given as `null`, the host saying it has none, is quiet. */
    checkDataManager(dataManager: IReportEditorDataManager<any>): void;
}

@Singleton
export class HostWarningService implements IHostWarningService {
    /** What each store is for, as the warning words it. */
    private readonly features: Readonly<Record<DataManagerStore, string>> = {
        audit: "the report's audit history",
        childReports: "starting a report for one of the report's people",
        comments: "review comments; review is offered only with them",
        formSettings: "the agency's settings for each form",
        numbers: "numbers the host deals, such as a ticket number",
        preferences: "the user's preferences",
        presets: "presets the user applies to a report",
        snapshots: "resuming a report as the user left it",
        templates: "templates a new report starts from"
    };
    /** The stores already warned of, so each is said once. */
    private readonly warned = new Set<DataManagerStore>();

    checkDataManager(dataManager: IReportEditorDataManager<any>): void {
        for (const store of Object.keys(this.features) as Array<DataManagerStore>) {
            // null says there is none; only a store left out entirely, by plain JavaScript or a cast, is the host's to fix
            if (dataManager[store] === undefined && !this.warned.has(store)) {
                this.warned.add(store);
                console.warn(`@forms/report-editor: the data manager leaves out "${store}" (${this.features[store]}). Pass null if the host has none.`);
            }
        }
    }
}
