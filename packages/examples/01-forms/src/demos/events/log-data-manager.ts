import { IReportViewerDataManager } from "@forms/report-viewer";

/** Writes one line to the event log. */
export type LogEvent = (name: string, payload?: unknown) => void;

/** Logs a call, then what it answered or why it failed, passing both through unchanged. */
function wrap<TArgs extends Array<unknown>, TResult>(name: string, call: (...args: TArgs) => Promise<TResult>, log: LogEvent): (...args: TArgs) => Promise<TResult> {
    return async (...args: TArgs) => {
        log(name, { args });

        try {
            const result = await call(...args);
            log(`${name} answered`, result);
            return result;
        }
        catch (error) {
            log(`${name} failed`, error instanceof Error ? error.message : error);
            throw error;
        }
    };
}

/** Wraps a data manager so every call is logged; a method it lacks stays absent. */
export function logDataManager<TData extends object>(manager: IReportViewerDataManager<TData>, log: LogEvent): IReportViewerDataManager<TData> {
    const optional = <TKey extends keyof IReportViewerDataManager<TData>>(key: TKey, call: ((...args: Array<any>) => Promise<unknown>) | undefined) =>
        call ? { [key]: wrap(key, call.bind(manager), log) } : {};

    const { preferences, snapshots } = manager;

    return {
        ...(preferences ? { preferences: { read: wrap("preferences.read", preferences.read.bind(preferences), log), write: wrap("preferences.write", preferences.write.bind(preferences), log) } } : {}),
        ...(snapshots ? {
            snapshots: {
                maxAge: snapshots.maxAge,
                clear: wrap("snapshots.clear", snapshots.clear.bind(snapshots), log),
                // the call is logged, never the key it answers with
                getKey: async () => {
                    log("snapshots.getKey");
                    return snapshots.getKey();
                },
                read: wrap("snapshots.read", snapshots.read.bind(snapshots), log),
                write: wrap("snapshots.write", snapshots.write.bind(snapshots), log)
            }
        } : {}),
        read: wrap("read", manager.read.bind(manager), log),
        ...optional("deletePreset", manager.deletePreset),
        ...optional("readPresets", manager.readPresets),
        ...optional("readTemplates", manager.readTemplates),
        ...optional("write", manager.write),
        ...optional("writeAudit", manager.writeAudit),
        ...optional("writeBundle", manager.writeBundle),
        ...optional("writeComments", manager.writeComments),
        ...optional("writePreset", manager.writePreset)
    };
}
