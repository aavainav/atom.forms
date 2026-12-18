import React from "react";
import { FToolbar } from "@forms/core";

import { ModalManager } from "../modal";
import { NotificationManager } from "../notification";

interface IWorkbenchProps {
    /** What sits at the toolbar's end, in a group of its own, such as Save. */
    readonly actions?: React.ReactNode;
    /** What sits at the toolbar's start, in groups of its own, such as a product's options. */
    readonly toolbar?: React.ReactNode;
}

/** The frame a product draws in: its toolbar pinned at the top with the notifications hung below it, the product's content beneath, and the modals. */
export function Workbench({ actions, children, toolbar }: React.PropsWithChildren<IWorkbenchProps>): React.JSX.Element {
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
            {children}
        </div>
    );
}
