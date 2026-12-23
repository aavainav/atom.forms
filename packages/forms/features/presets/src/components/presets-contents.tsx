import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useService } from "@common/react";
import { useControllerManager, useForm, IModalOptions, FormModel, FButton, FListGroup, FListGroupCheckbox, FLoadingIndicator, FOffCanvas } from "@forms/core";
import { IAuditController } from "@forms/feature-audit";

import { PresetList } from "./preset-list";
import { PresetPreview } from "./preset-preview";
import { emptySaveRequest, getSaveBlocker, PresetSaveForm } from "./preset-save-form";
import { IPresetStore, IReportPreset } from "../models";
import { IPresetService, ISaveRequest } from "../services";

/** The part of the report editor's data manager the panel reads. */
export interface IPresetsDataManager {
    /** Where the presets come from, and where a saved one goes; `null` for none. */
    readonly presets: IPresetStore<any> | null;
}

/** What whoever renders the panel hands it. */
export interface IPresetsContentsProps {
    /** Where the presets come from, and where a saved one goes; without one there are none. */
    readonly dataManager?: IPresetsDataManager;

    /** Closes the panel the contents are in. */
    readonly onClose: () => void;
    /** Invoked when the presets cannot be loaded, or one cannot be applied, saved or deleted. */
    readonly onError: (message: string) => void;
    /** Opens a modal at the report editor's root. */
    readonly showModal: (options: IModalOptions) => void;
}

/** Names the variants a preset is for, by their titles, as the list says it: "For the Trial form". */
function describeVariants(preset: IReportPreset<any>, form: FormModel<any>): string {
    const ids = preset.variants ?? [form.getDefaultVariant()!.id];
    const titles = form.variants.filter(variant => ids.includes(variant.id)).map(variant => variant.title);

    return `For the ${titles.join(" or ")} form`;
}

/** What the presets panel shows: the presets, what one would do, and the step saving one. */
export function PresetsContents({ dataManager, onClose, onError, showModal }: IPresetsContentsProps): React.JSX.Element {
    const controllers = useControllerManager();

    const presetService = useService<IPresetService>(IPresetService);

    const [draft, setDraft] = useState<ISaveRequest>(emptySaveRequest);
    const [isApplying, setIsApplying] = useState(false);
    // true only until the first read is answered; a read after saving or deleting keeps the list on screen
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [overwrite, setOverwrite] = useState(false);
    const [presets, setPresets] = useState<ReadonlyArray<IReportPreset<any>>>([]);
    const [selected, setSelected] = useState<string | undefined>();

    // read through the hook, so the preview follows the form as it is edited and as presets are applied
    const form = useForm<FormModel<any>>(controllers.getFormController());
    const store = dataManager?.presets;

    const loadPresets = useCallback(async (): Promise<void> => {
        try {
            setPresets(await store?.read() ?? []);
        }
        catch {
            onError("The presets could not be loaded.");
        }
        finally {
            setIsLoading(false);
        }
    }, [store, onError]);

    // read each time the panel opens, not when the form loads, so a list the host keeps changing is not stale
    useEffect(() => {
        void loadPresets();
    }, [loadPresets]);

    // what the report holds, read once for each form it is, since the save step lists all of it and is rendered for every keystroke of a name
    const current = useMemo(() => form.extractData(), [form]);
    const preset = presets.find(entry => entry.id === selected);
    const plan = useMemo(() => preset && presetService.plan(preset, current, form.readOnlyFields, overwrite), [current, form, overwrite, preset, presetService]);
    // what the save step lists is worked out only while it is showing, since on a large report it runs to hundreds of rows; a number belongs to this report alone, so it is never offered
    const groups = useMemo(() => isSaving ? presetService.getSavableGroups(form.clearAssignedNumbers().extractData(), form.readOnlyFields) : [], [form, isSaving, presetService]);
    const lists = useMemo(() => isSaving ? presetService.getPageLists(current) : [], [current, isSaving, presetService]);
    // a preset for another variant of the form is listed but cannot be chosen, and says which it is for
    const unavailable = useMemo(() => new Map(presets
        .filter(entry => !presetService.fitsVariant(entry, form))
        .map(entry => [entry.id, describeVariants(entry, form)])), [form, presets, presetService]);
    const blocker = getSaveBlocker(draft);
    const canApply = !!plan && (plan.fields.length > 0 || plan.pages.length > 0) && !isApplying;

    const apply = async (): Promise<void> => {
        if (!preset) {
            return;
        }

        setIsApplying(true);

        try {
            await presetService.apply(controllers, preset, overwrite);
        }
        catch (error) {
            onError(error instanceof Error ? error.message : "The preset could not be applied.");
        }
        finally {
            setIsApplying(false);
        }
    };

    const startSaving = (): void => {
        setDraft(emptySaveRequest);
        setIsSaving(true);
    };

    const save = async ({ pageCounts, selected, title }: ISaveRequest): Promise<void> => {
        if (!store?.create) {
            return;
        }

        const variant = form.getVariant();
        // a number belongs to this report alone, so a preset never carries one; stamped with its variant, since its data holds only that variant's fields
        const saved: IReportPreset = { data: presetService.toPresetData(form.clearAssignedNumbers().extractData(), selected, pageCounts), id: crypto.randomUUID(), isPersonal: true, title, ...(variant ? { variants: [variant] } : {}) };

        try {
            await store.create(saved);
            controllers.getController<IAuditController>(IAuditController).recordPresetSaved(saved.id, [...selected, ...pageCounts]);

            setIsSaving(false);
            setSelected(saved.id);
            await loadPresets();
        }
        catch (error) {
            onError(error instanceof Error ? error.message : "The preset could not be saved.");
        }
    };

    const remove = (): void => {
        if (!preset || !store?.delete) {
            return;
        }

        const { id, title } = preset;
        // bound now, since it is called once the user confirms
        const deletePreset = store.delete.bind(store);

        const confirmDelete = async (): Promise<void> => {
            try {
                await deletePreset(id);
                controllers.getController<IAuditController>(IAuditController).recordPresetDeleted(id);
                setSelected(undefined);
                await loadPresets();
            }
            catch (error) {
                onError(error instanceof Error ? error.message : "The preset could not be deleted.");
            }
        };

        // the confirm modal the workbench builds, asked for through showModal
        showModal({
            title: "Delete this preset?",
            content: `"${title}" will be deleted, and cannot be applied again.`,
            actions: [
                { title: "Cancel", invoke: async () => ({ result: true }) },
                { title: "Delete", primary: true, invoke: async () => { await confirmDelete(); return { result: true }; } }
            ],
            persistent: true
        });
    };

    return (
        <>
            <FOffCanvas.Header borderVisibility="visible" onClose={onClose}><h5>{isSaving ? "Save as preset" : "Presets"}</h5></FOffCanvas.Header>
            <FOffCanvas.Body>
                {isLoading
                    ? <FLoadingIndicator message="Loading presets..." />
                    : isSaving
                        ? <PresetSaveForm groups={groups} lists={lists} value={draft} onChange={setDraft} />
                        : (
                            <>
                                <PresetList canSave={!!store?.create} presets={presets} selected={selected} unavailable={unavailable} onSelect={setSelected} />
                                {plan && <PresetPreview plan={plan} />}
                            </>
                        )}
            </FOffCanvas.Body>
            {!isLoading && !isSaving && (
                <FOffCanvas.Footer borderVisibility="visible" direction="vertical">
                    <FListGroup borderless>
                        <FListGroupCheckbox id="presets-overwrite" checked={overwrite} label="Overwrite what is already answered" onChange={setOverwrite} />
                    </FListGroup>
                    <div className="d-flex justify-content-between mt-2">
                        <div>
                            {store?.create && <FButton id="presets-save-button" variant="light" type="button" text="Save as preset" onClick={startSaving} />}
                            {preset?.isPersonal && store?.delete && <FButton id="presets-delete-button" variant="light" type="button" text="Delete" onClick={remove} />}
                        </div>
                        <FButton id="presets-apply-button" variant="primary" type="button" disabled={!canApply} text="Apply" onClick={apply} />
                    </div>
                </FOffCanvas.Footer>
            )}
            {isSaving && (
                // the actions are here rather than beneath the list, which on a full report is far too long to scroll to before Save can be reached
                <FOffCanvas.Footer borderVisibility="visible" contentAlignment="center" contentJustify="between">
                    <span id="presets-save-hint" className="small text-muted">{blocker ?? `${draft.selected.size + draft.pageCounts.size} to keep`}</span>
                    <div>
                        <FButton id="preset-cancel-button" variant="light" type="button" text="Cancel" onClick={() => setIsSaving(false)} />
                        <FButton id="preset-save-button" variant="primary" type="button" disabled={!!blocker} text="Save" onClick={() => save(draft)} />
                    </div>
                </FOffCanvas.Footer>
            )}
        </>
    );
}
