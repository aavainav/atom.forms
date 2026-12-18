import React from "react";
import { useControllerState, FOffCanvas, FToolbar } from "@forms/core";

import { ModalManager } from "../modal";
import { NotificationManager } from "../notification";
import { IPanelController } from "../../controllers";

interface IWorkbenchProps {
    /** What sits at the toolbar's end, in a group of its own, such as Save. */
    readonly actions?: React.ReactNode;
    /** What the side panel holds, such as the open panel's contents; drawn while it is closed too, so it can hear what opens one. */
    readonly panel?: React.ReactNode;
    /** What sits at the toolbar's start, in groups of its own, such as a product's options. */
    readonly toolbar?: React.ReactNode;
}

/** The frame a product draws in: its toolbar pinned at the top with the notifications hung below it, the product's content beneath, the modals, and a side panel opened through the panel controller of the controllers provided above it. */
export function Workbench({ actions, children, panel, toolbar }: React.PropsWithChildren<IWorkbenchProps>): React.JSX.Element {
    const openPanel = useControllerState<IPanelController, string | undefined>(IPanelController, current => current.open);

    return (
        <div className="f-workbench">
            <ModalManager />
            <div className="f-workbench__top">
                {/* the theme hides the bar when neither draws anything */}
                <FToolbar>
                    {toolbar}
                    {actions}
                </FToolbar>
                <NotificationManager />
            </div>
            {/* outside the pinned top, a stacking context in which the panel would rank no higher than the bar */}
            <FOffCanvas id="workbench-panel" isOpen={openPanel !== undefined} placement="end">
                {panel}
            </FOffCanvas>
            {children}
        </div>
    );
}
