import React, { useState } from "react";

import { IWizardAnswer, IWizardInstance, IWizardListStep, IWizardSectionStep } from "../../controllers/layout-controller";

import { FAccordion } from "../accordion";
import { FButton } from "../button";
import { withReason } from "../page/page";
import { FWizardAnswers } from "./wizard-answers";

interface IFWizardListProps {
    /** Why an entry can't be added, which closes Add and shows on it; it is open when left out. */
    readonly addDisabledReason?: string;
    /** Whether entries can be added and removed at all; Add and Remove are left out while the form isn't editable. */
    readonly isEditable: boolean;
    /** The list step whose entries it shows. */
    readonly step: IWizardListStep;

    /** The filled boxes of an entry's steps, shown when it is opened. */
    getAnswers(steps: ReadonlyArray<IWizardSectionStep>): Array<IWizardAnswer>;
    /** Why an entry can't be removed, which closes its Remove and shows on it; open when it answers undefined. */
    getRemoveDisabledReason(instance: IWizardInstance): string | undefined;
    /** Adds an entry. */
    onAdd(): void;
    /** Goes into an entry to change it. */
    onEdit(instance: IWizardInstance): void;
    /** Removes an entry. */
    onRemove(instance: IWizardInstance): void;
}

/** A list step's entries, each headed by what it holds and opening to show it, to edit or remove, and one to add; all closed whenever the list is shown. */
export const FWizardList = ({ addDisabledReason, isEditable, step, getAnswers, getRemoveDisabledReason, onAdd, onEdit, onRemove }: IFWizardListProps): React.JSX.Element => {
    // only while the list shows: leaving it, or going into an entry, closes them all again
    const [openEntries, setOpenEntries] = useState<ReadonlySet<string>>(new Set());

    const toggle = (pageId: string, isOpen: boolean): void => setOpenEntries(current => {
        const next = new Set(current);

        if (isOpen) {
            next.add(pageId);
        } else {
            next.delete(pageId);
        }

        return next;
    });

    return (
        <div className="f-wizard-list">
            {step.instances.map(instance => {
                const isOpen = openEntries.has(instance.pageId);
                const removeReason = getRemoveDisabledReason(instance);

                return (
                    <FAccordion
                        key={instance.pageId}
                        actions={isEditable && <>
                            <FButton text="Edit" variant="light" onClick={() => onEdit(instance)} />
                            {withReason(<FButton disabled={!!removeReason} text="Remove" variant="outline-danger" onClick={() => onRemove(instance)} />, removeReason)}
                        </>}
                        // what it holds, or the list's own name until it holds anything
                        heading={instance.summary ?? step.title}
                        id={`wizard-entry-${instance.pageId}`}
                        isOpen={isOpen}
                        onToggle={next => toggle(instance.pageId, next)}
                    >
                        {/* worked out only for an open entry */}
                        {isOpen && <FWizardAnswers answers={getAnswers(instance.steps)} />}
                    </FAccordion>
                );
            })}
            {isEditable && (
                <div className="f-wizard-list__add">
                    {withReason(<FButton disabled={!!addDisabledReason} icon="plus" id="wizard-add" text={`Add ${step.title}`} variant="light" onClick={onAdd} />, addDisabledReason)}
                </div>
            )}
        </div>
    );
};
