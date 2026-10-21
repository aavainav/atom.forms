import React from "react";

import { IWizardInstance, IWizardListStep } from "../../controllers/layout-controller";

import { FButton } from "../button";
import { withReason } from "../page/page";

interface IFWizardListProps {
    /** Why an entry can't be added, which closes Add and shows on it; it is open when left out. */
    readonly addDisabledReason?: string;
    /** Whether entries can be added and removed at all; Add and Remove are left out while the form isn't editable. */
    readonly isEditable: boolean;
    readonly step: IWizardListStep;

    /** Why an entry can't be removed, which closes its Remove and shows on it; open when it answers undefined. */
    getRemoveDisabledReason(instance: IWizardInstance): string | undefined;
    onAdd(): void;
    onEdit(instance: IWizardInstance): void;
    onRemove(instance: IWizardInstance): void;
}

/** A list step's entries, each to fill in or remove, and one to add. */
export const FWizardList = ({ addDisabledReason, isEditable, step, getRemoveDisabledReason, onAdd, onEdit, onRemove }: IFWizardListProps): React.JSX.Element => {
    return (
        <div className="f-wizard-list">
            {step.instances.map(instance => {
                const removeReason = getRemoveDisabledReason(instance);

                return (
                    <div key={instance.pageId} className="f-wizard-list__row">
                        <span className="f-wizard-list__title">{instance.title}</span>
                        <FButton variant="light" text={isEditable ? "Edit" : "View"} onClick={() => onEdit(instance)} />
                        {isEditable && withReason(<FButton variant="outline-danger" text="Remove" disabled={!!removeReason} onClick={() => onRemove(instance)} />, removeReason)}
                    </div>
                );
            })}
            {isEditable && (
                <div className="f-wizard-list__add">
                    {withReason(<FButton id="wizard-add" variant="light" icon="plus" text={`Add ${step.title}`} disabled={!!addDisabledReason} onClick={onAdd} />, addDisabledReason)}
                </div>
            )}
        </div>
    );
};
