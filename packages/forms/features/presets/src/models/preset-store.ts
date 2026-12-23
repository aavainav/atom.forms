import { IReportData, ReadOnlyFields } from "@forms/core";

/** Where the host keeps the presets a user can apply to the report they are writing. */
export interface IPresetStore<TData extends object = IReportData> {
    /** Creates a preset the user saved from the report, and may refuse by throwing. Without it the panel offers no way to save one. */
    create?(preset: IReportPreset<TData>): Promise<void>;
    /** Deletes a preset the user saved. Without it a personal preset cannot be deleted. */
    delete?(id: string): Promise<void>;
    /** Lists the presets a user can apply to the report they are writing, data and all. */
    read(): Promise<ReadonlyArray<IReportPreset<TData>>>;
}

/** Data the user can apply to the report they are writing. */
export interface IReportPreset<TData extends object = IReportData> {
    /** What the preset sets, in the form's own contract. A list of pages is paired with the report's by position. */
    readonly data: Partial<TData>;
    /** Says a little more about what the preset sets, shown under its title. */
    readonly description?: string;
    /** The heading the preset is listed under in the panel. */
    readonly group?: string;
    /** Identifies the preset, and is what the audit records when it is applied. */
    readonly id: string;
    /** One the current user saved, listed under "My presets" and open to being deleted. */
    readonly isPersonal?: boolean;
    /** Which of `data` the host considers settled: applying the preset locks them. A personal preset never has any. */
    readonly readOnlyFields?: ReadOnlyFields<TData>;
    /** What the preset is called in the panel. */
    readonly title: string;
    /** The variants of the form the preset is for, by id. The form's default variant when omitted; ignored for a form with no variants. */
    readonly variants?: ReadonlyArray<string>;
}
