import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useService } from "@common/react";
import { IResolvedFormCatalogItem } from "@forms/catalog";
import { FLoadingIndicator, FOffCanvas, IControllerManager, IRuleIssue } from "@forms/core";
import { ReviewContents } from "@forms/review";
import { IViolationSelectorService } from "@forms/violations";

import { ValidationContents } from "../validation";
import { IModalService, IPresetSelectorService, IReportViewerDataManager, IReportViewerService, IReviewService, IValidationService } from "../../services";

/**
 * The violations selector, loaded only once its panel is first opened -- and only then is the chunk carrying its list
 * rows fetched at all.
 */
const ViolationsContents = lazy(() => import("@forms/violations").then(module => ({ default: module.ViolationsContents })));

/** The presets panel's contents, loaded only once its panel is first opened. */
const PresetsContents = lazy(() => import("./presets-contents").then(module => ({ default: module.PresetsContents })));

/** The side panels the report viewer offers; at most one is open. */
type PanelId = "presets" | "review" | "validation" | "violations";

/** What the spinner says while a lazily loaded panel arrives. */
const loadingMessages: Partial<Record<PanelId, string>> = {
    presets: "Loading presets...",
    violations: "Loading violations..."
};

interface IPanelManagerProps {
    /** The catalog item the form was loaded from; printing/violations resolve against it. */
    readonly catalogItem: IResolvedFormCatalogItem;
    /** The controllers belonging to the form the panels act on. */
    readonly controllers: IControllerManager;
    /** Where the presets come from. */
    readonly dataManager?: IReportViewerDataManager<any>;
    /** Reports a panel's failure through the report viewer's notifications. */
    readonly onError: (message: string) => void;
}

/**
 * Mounts the report viewer's one side panel, at its root rather than inside the options bar: the bar is
 * `position-fixed`, its own stacking context, which ranks anything fixed inside it only against its own contents
 * regardless of z-index -- `ModalManager` sits here for the same reason.
 *
 * It keeps which panel is open, so opening one replaces whichever was, and holds only that panel's contents: each
 * package declares what its panel shows, and the others are unmounted, so a panel starts afresh each time it opens.
 * The option buttons ask for a panel through the services they already raise; a request for a panel the form does
 * not offer opens nothing.
 */
export default function PanelManager({ catalogItem, controllers, dataManager, onError }: IPanelManagerProps): React.JSX.Element {
    const modalService = useService<IModalService>(IModalService);
    const presetSelectorService = useService<IPresetSelectorService>(IPresetSelectorService);
    const reportViewerService = useService<IReportViewerService>(IReportViewerService);
    const reviewService = useService<IReviewService>(IReviewService);
    const validationService = useService<IValidationService>(IValidationService);
    const violationSelectorService = useService<IViolationSelectorService>(IViolationSelectorService);

    const [openPanel, setOpenPanel] = useState<PanelId>();
    const [issues, setIssues] = useState<ReadonlyArray<IRuleIssue>>([]);

    /** Whether the form offers the panel: presets to an editable form whose host has some, review where it can be done, violations to a form with a list. */
    const canOffer = (id: PanelId): boolean => {
        const form = controllers.getFormController().form;

        switch (id) {
            case "presets":
                return form.mode === "editable" && !!dataManager?.readPresets;
            case "review":
                return reportViewerService.canReview(form, dataManager);
            case "violations":
                return !!form.violationListId;
            default:
                return true;
        }
    };

    // read through a ref, so the listeners below see the form and host as they are now without subscribing again
    const canOfferRef = useRef(canOffer);
    canOfferRef.current = canOffer;

    useEffect(() => {
        const open = (id: PanelId): void => {
            if (canOfferRef.current(id)) {
                setOpenPanel(id);
            }
        };

        const listeners = [
            presetSelectorService.onOpenSelector(() => open("presets")),
            reviewService.onTogglePanel(() => setOpenPanel(current => current === "review" ? undefined : canOfferRef.current("review") ? "review" : current)),
            violationSelectorService.onOpenSelector(() => open("violations")),
            validationService.onShowIssues(result => {
                setIssues(result);
                // only new issues force the panel open; re-validating a clean report updates an already-open
                // panel's content without forcing it open, and a clean first validation never auto-opens it
                if (result.length > 0) {
                    setOpenPanel("validation");
                }
            })
        ];

        return () => listeners.forEach(listener => listener.remove());
    }, [presetSelectorService, reviewService, validationService, violationSelectorService]);

    const close = useCallback(() => setOpenPanel(undefined), []);

    const contents = (): React.ReactNode => {
        switch (openPanel) {
            case "presets":
                return dataManager && <PresetsContents controllers={controllers} dataManager={dataManager} onClose={close} onError={onError} />;
            case "review":
                return <ReviewContents controllers={controllers} showModal={options => modalService.showModal(options)} onClose={close} />;
            case "validation":
                return <ValidationContents controllers={controllers} issues={issues} onClose={close} />;
            case "violations":
                return <ViolationsContents catalogItem={catalogItem} controllers={controllers} onClose={close} onError={onError} />;
            default:
                return null;
        }
    };

    return (
        <FOffCanvas id="report-viewer-panel" isOpen={openPanel !== undefined} placement="end">
            {/* the violations and presets contents load the first time their panel opens; the spinner holds their place meanwhile */}
            <Suspense fallback={<FLoadingIndicator message={openPanel && loadingMessages[openPanel]} />}>{contents()}</Suspense>
        </FOffCanvas>
    );
}
