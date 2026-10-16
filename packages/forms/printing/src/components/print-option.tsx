import React from "react";
import { useService } from "@common/react";
import { IResolvedFormCatalogItem } from "@forms/catalog";
import { IControllerManager, IModalOptions, FButton, FIcon, FTooltip, TooltipPlacement } from "@forms/core";

import { PrintDialog } from "./print-dialog";
import { IPrintRequest, IPrintService } from "../services";

/** The print option's props, declared here rather than imported so nothing in this package depends on whoever renders it -- the dialog opens via a `showModal` handed in, and `onError` reports failures, both belonging to the host. */
export interface IPrintOptionProps {
    /** The catalog item the form was loaded from, which its printable copies are resolved by. */
    readonly catalogItem: IResolvedFormCatalogItem;
    /** The controllers belonging to the form being printed. */
    readonly controllers: IControllerManager;
    /** The name the option is offered under, shown as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as whoever renders it lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
    /** Opens a modal at the root of whatever is hosting this option - never inside the toolbar, which is a stacking context. */
    readonly showModal: (options: IModalOptions) => void;
    /** Invoked when the report cannot be printed. */
    readonly onError?: (message: string) => void;
}

/** Defines the option for printing the current report as one of the copies the form publishes. */
export const PrintOption = ({ catalogItem, controllers, title, tooltipPlacement, showModal, onError }: IPrintOptionProps): React.JSX.Element => {
    const printService = useService<IPrintService>(IPrintService);

    const print = async (request: IPrintRequest): Promise<void> => {
        try {
            await printService.print(controllers, catalogItem, request);
        }
        catch (error) {
            onError?.(error instanceof Error ? error.message : "The report could not be printed.");
        }
    };

    const showDialog = (): void => {
        // read when the dialog opens, since the service is the registry
        const profiles = printService.getProfiles(catalogItem);

        // the modal's actions are fixed when it opens, so the dialog reports each choice back here
        let request: IPrintRequest = { profileId: profiles[0]?.id ?? "", layout: profiles[0]?.layout ?? "top-down" };

        // shown through showModal so it opens at the viewer's root, not under the fixed options bar's backdrop
        showModal({
            title: "Print report",
            content: PrintDialog,
            contentProps: {
                initial: request,
                profiles,
                onChange: (updated: IPrintRequest) => { request = updated; }
            },
            close: { invoke: async () => ({ result: true }) },
            actions: [
                { title: "Cancel", invoke: async () => ({ result: true }) },
                {
                    title: "Print",
                    primary: true,
                    invoke: async () => {
                        // not awaited: printing waits for the dialog to leave the page
                        void print(request);
                        return { result: true };
                    }
                }
            ]
        });
    };

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="print-button" variant="light" type="button" onClick={showDialog}>
                <FIcon icon="printer" />
            </FButton>
        </FTooltip>
    );
}
