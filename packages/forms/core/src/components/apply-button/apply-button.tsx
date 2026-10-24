import React, { useState } from "react";

import { IControllerManager } from "../../controllers/controller-manager";
import { IDragAndDropController } from "../../controllers/drag-and-drop-controller";
import { INavigationController } from "../../controllers/navigation-controller";
import { useActivePageId } from "../../hooks/use-active-page-id";
import { useDropTargets } from "../../hooks/use-drop-targets";
import { IDraggableItem } from "../../models/import/draggable-item";

import { FBadge } from "../badge";
import { FButton } from "../button";
import { FListGroup } from "../list-group";
import { FListGroupItem } from "../list-group-item";

interface IFApplyButtonProps {
    /** The controllers of the form the item is applied to: its dropzones, and the page showing. */
    readonly controllers: IControllerManager;
    /** The item applied, as its draggable carries it. */
    readonly item: IDraggableItem;
    /** Whether the item cannot currently be applied, as when its draggable is disabled. Default false. */
    readonly disabled?: boolean;
}

/** Applies a draggable item without dragging: one matching zone on the page is filled straight away, several are listed. */
export default function FApplyButton({ controllers, item, disabled = false }: IFApplyButtonProps): React.JSX.Element {
    const [isOpen, setIsOpen] = useState(false);
    
    const activePageId = useActivePageId(controllers.getController(INavigationController));
    const targets = useDropTargets(controllers.getController(IDragAndDropController))
        .filter(target => target.type === item.type && target.pageId === activePageId);
    const open = targets.filter(target => !target.isClosed);

    const apply = async (fill: (item: IDraggableItem) => Promise<void>): Promise<void> => {
        setIsOpen(false);
        await fill(item);
    };

    if (targets.length === 0) {
        return <FButton type="button" variant="light" size="small" text={`Nothing here takes a ${item.type}`} disabled />;
    }

    if (targets.length === 1) {
        const [target] = targets;

        return <FButton type="button" variant="light" size="small" text={target.isClosed ? `${target.title} is locked` : `Fill ${target.title}`} disabled={disabled || target.isClosed} onClick={() => apply(target.fill)} />;
    }

    // Escape closes the list, as a menu does
    return (
        <div onKeyDown={event => { if (event.key === "Escape") setIsOpen(false); }}>
            <FButton type="button" variant="light" size="small" text="Apply to…" disabled={disabled || open.length === 0} onClick={() => setIsOpen(current => !current)} />
            {isOpen && (
                <FListGroup>
                    {targets.map(target => (
                        <FListGroupItem key={target.id} disabled={target.isClosed} onClick={() => apply(target.fill)}>
                            {target.title} {target.isClosed && <FBadge variant="secondary">Locked</FBadge>}
                        </FListGroupItem>
                    ))}
                </FListGroup>
            )}
        </div>
    );
}
