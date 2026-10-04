import React, { useCallback, useState } from "react";
import { useService } from "@common/react";
import { IFormCatalogItem } from "@forms/catalog";
import { emptyPreferences, useForm, IControllerManager, FAsyncLoader, FButton, FLoadingIndicator, FOffCanvas } from "@forms/core";

import { ViolationSelectionList } from "./violation-selection-list";
import { isViolationsClosed, IViolation } from "../models";
import { IViolationService } from "../services";

/** How many violations may be ticked before the rest of the list stops accepting picks. */
const maxSelectedViolations = 5;

/** The contents' props, declared here rather than imported so nothing in this package depends on whoever renders it -- `onError` reports a failure for the same reason, since notifications belong to the host, not the panel. */
export interface IViolationsContentsProps {
    /** The catalog item the form was loaded from, which the binding is resolved by. */
    readonly catalogItem: IFormCatalogItem;
    /** The controllers belonging to the form the panel acts on. */
    readonly controllers: IControllerManager;
    /** Closes the panel the contents are in: the header's close button, and once the chosen violations are applied. */
    readonly onClose: () => void;
    /** Invoked when the list cannot be loaded or a chosen violation cannot be applied. */
    readonly onError?: (message: string) => void;
}

/**
 * What the violation selector panel shows: the searchable list, and the button adding the chosen ones. Whoever mounts
 * it supplies the off-canvas around it, and mounts it only while the panel is open, so it starts afresh each time.
 */
export function ViolationsContents({ catalogItem, controllers, onClose, onError }: IViolationsContentsProps): React.JSX.Element {
    const violationService = useService<IViolationService>(IViolationService);

    const [isApplying, setIsApplying] = useState(false);
    const [selected, setSelected] = useState<ReadonlySet<string>>(new Set<string>());

    const binding = violationService.getBinding(catalogItem);

    // the form is read through the hook rather than off the controller, so deleting a page while the panel is open
    // frees the violation that was on it here as well, rather than showing whatever the citation held when it opened
    const form = useForm(controllers.getFormController());

    /** The violations the citation already carries, by id: ticked and locked in the list, and counted against the cap. Read afresh each render, so a deleted page frees its violation. */
    const getApplied = (violations: ReadonlyArray<IViolation>): ReadonlySet<string> =>
        new Set((binding && violations.length ? binding.getApplied(controllers, violations) : []).map(violation => violation.id));

    // `controllers.preferences` is a plain property, not something a re-render follows on its own, so the favorited
    // codes are tracked here and updated directly by `toggleFavorite` rather than read fresh off the controllers
    // on every render
    const [favorites, setFavorites] = useState<ReadonlySet<string>>(
        () => new Set(binding ? controllers.preferences?.violationFavorites[binding.listId] ?? [] : []));

    // the list is loaded when the panel opens rather than when the form does, so the chunk carrying a jurisdiction's
    // code list is not fetched by an officer who never opens the selector; a list that fails is said so, and left empty
    const loadViolations = useCallback(async (): Promise<ReadonlyArray<IViolation>> => {
        if (!binding) {
            return [];
        }

        try {
            return await violationService.getViolations(binding.listId);
        }
        catch {
            onError?.("The violations could not be loaded.");
            return [];
        }
    }, [binding, violationService, onError]);

    const toggle = useCallback((id: string, applied: ReadonlySet<string>) => {
        // a violation already on the citation is ticked and locked, and is taken off only by deleting its page
        if (applied.has(id)) {
            return;
        }

        setSelected(current => {
            if (!current.has(id) && applied.size + current.size >= maxSelectedViolations) {
                // the list disables its unticked rows at the cap, so this only catches a pick that got past that
                return current;
            }

            const next = new Set(current);
            next.has(id) ? next.delete(id) : next.add(id);

            return next;
        });
    }, []);

    const toggleFavorite = useCallback((id: string) => {
        if (!binding) {
            return;
        }

        const current = controllers.preferences ?? emptyPreferences;
        const existing = current.violationFavorites[binding.listId] ?? [];
        const updated = existing.includes(id) ? existing.filter(favorite => favorite !== id) : [...existing, id];

        controllers.setPreferences({ ...current, violationFavorites: { ...current.violationFavorites, [binding.listId]: updated } });
        setFavorites(new Set(updated));
    }, [binding, controllers]);

    const add = async (violations: ReadonlyArray<IViolation>, applied: ReadonlySet<string>): Promise<void> => {
        if (!binding) {
            return;
        }

        // the selector is closed to a form that has closed its violations, but it may already have been open
        if (isViolationsClosed(form, binding)) {
            onError?.("The violations cannot be changed on this form.");
            return;
        }

        // only the newly ticked ones are handed over: the rest are already on the citation, and applying them a
        // second time would write a second page for a charge it already carries. they are handed over in the order
        // the list offers them rather than the order they were ticked in, so the pages come out in the order an
        // officer reading the panel would expect
        const chosen = violations.filter(violation => selected.has(violation.id) && !applied.has(violation.id));
        if (!chosen.length) {
            return;
        }

        setIsApplying(true);

        try {
            await binding.apply(controllers, chosen);
            onClose();
        }
        catch (error) {
            onError?.(error instanceof Error ? error.message : "The violations could not be added to the form.");
        }
        finally {
            setIsApplying(false);
        }
    };

    return (
        <>
            <FOffCanvas.Header borderVisibility="visible" onClose={onClose}><h5>Violations</h5></FOffCanvas.Header>
            <FAsyncLoader op={loadViolations} loading={<FOffCanvas.Body><FLoadingIndicator message="Loading violations..." /></FOffCanvas.Body>}>
                {(violations: ReadonlyArray<IViolation>) => {
                    const applied = getApplied(violations);

                    return (
                        <>
                            <FOffCanvas.Body>
                                <ViolationSelectionList
                                    applied={applied}
                                    controller={controllers.getDragAndDropController()}
                                    favorites={favorites}
                                    maxSelected={maxSelectedViolations}
                                    selected={selected}
                                    violations={violations}
                                    onToggle={id => toggle(id, applied)}
                                    onToggleFavorite={toggleFavorite}
                                />
                            </FOffCanvas.Body>
                            <div className="f-offcanvas__footer d-flex align-items-center justify-content-between border-top p-3">
                                <span className="small text-muted">{applied.size + selected.size} of {maxSelectedViolations} selected</span>
                                <FButton
                                    id="violations-add-button"
                                    variant="primary"
                                    type="button"
                                    disabled={selected.size === 0 || isApplying}
                                    text="Add"
                                    onClick={() => add(violations, applied)}
                                />
                            </div>
                        </>
                    );
                }}
            </FAsyncLoader>
        </>
    );
}
