import { IReportEditorDataManager } from "@forms/report-editor";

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

/** Wraps a data manager so every call is logged; a store or method it lacks stays absent. */
export function logDataManager<TData extends object>(manager: IReportEditorDataManager<TData>, log: LogEvent): IReportEditorDataManager<TData> {
    const optional = <TKey extends keyof IReportEditorDataManager<TData>>(key: TKey, call: ((...args: Array<any>) => Promise<unknown>) | undefined) =>
        call ? { [key]: wrap(key, call.bind(manager), log) } : {};

    const { audit, comments, formSettings, numbers, preferences, record, snapshots } = manager;

    return {
        audit: audit ? { write: wrap("audit.write", audit.write.bind(audit), log) } : audit,
        comments: comments ? { write: wrap("comments.write", comments.write.bind(comments), log) } : comments,
        formSettings: formSettings ? { read: wrap("formSettings.read", formSettings.read.bind(formSettings), log) } : formSettings,
        numbers: numbers ? {
            assign: wrap("numbers.assign", numbers.assign.bind(numbers), log),
            ...(numbers.release ? { release: wrap("numbers.release", numbers.release.bind(numbers), log) } : {})
        } : numbers,
        preferences: preferences ? { read: wrap("preferences.read", preferences.read.bind(preferences), log), write: wrap("preferences.write", preferences.write.bind(preferences), log) } : preferences,
        record: {
            read: wrap("record.read", record.read.bind(record), log),
            ...(record.write ? { write: wrap("record.write", record.write.bind(record), log) } : {}),
            ...(record.writeBundle ? { writeBundle: wrap("record.writeBundle", record.writeBundle.bind(record), log) } : {})
        },
        snapshots: snapshots ? {
            maxAge: snapshots.maxAge,
            delete: wrap("snapshots.delete", snapshots.delete.bind(snapshots), log),
            // the call is logged, never the key it answers with
            getKey: async () => {
                log("snapshots.getKey");
                return snapshots.getKey();
            },
            read: wrap("snapshots.read", snapshots.read.bind(snapshots), log),
            write: wrap("snapshots.write", snapshots.write.bind(snapshots), log)
        } : snapshots,
        ...optional("deletePreset", manager.deletePreset),
        ...optional("readPresets", manager.readPresets),
        ...optional("readTemplates", manager.readTemplates),
        ...optional("writePreset", manager.writePreset)
    };
}
