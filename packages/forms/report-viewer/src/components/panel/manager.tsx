import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useService } from "@common/react";
import { AuditContents } from "@forms/audit";
import { IResolvedFormCatalogItem } from "@forms/catalog";
import { useControllers, FLoadingIndicator, FOffCanvas, IControllerManager, IRuleIssue } from "@forms/core";
import { ReviewContents } from "@forms/review";
import { IViolationSelectorService } from "@forms/violations";

import { ValidationContents } from "../validation";
import { DictationContents } from "../dictation";
import { DetailsContents } from "./details-contents";
import { IPanelController, PanelId } from "../../controllers";
import { IModalService, IPresetSelectorService, IReportViewerDataManager, IReportViewerService, IReviewService, IValidationService, ReportViewerOptionRuleOverrides } from "../../services";

/** The violations selector, loaded the first time its panel opens. */
const ViolationsContents = lazy(() => import("@forms/violations").then(module => ({ default: module.ViolationsContents })));

/** The presets panel's contents, loaded only once its panel is first opened. */
const PresetsContents = lazy(() => import("./presets-contents").then(module => ({ default: module.PresetsContents })));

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
    /** The host's changes to the report viewer's own rules for its options, which decide its panels too. */
    readonly optionRules?: ReportViewerOptionRuleOverrides;
}

/** The report viewer's one side panel, holding only the open panel's contents; mounted at the root, outside the fixed options bar. */
export default function PanelManager({ catalogItem, controllers, dataManager, onError, optionRules }: IPanelManagerProps): React.JSX.Element {
    const modalService = useService<IModalService>(IModalService);
    const presetSelectorService = useService<IPresetSelectorService>(IPresetSelectorService);
    const reportViewerService = useService<IReportViewerService>(IReportViewerService);
    const reviewService = useService<IReviewService>(IReviewService);
    const validationService = useService<IValidationService>(IValidationService);
    const violationSelectorService = useService<IViolationSelectorService>(IViolationSelectorService);

    // which panel is open is the form's, so a session snapshot can keep it
    const panel = controllers.getController(IPanelController);
    const openPanel = useControllers(controllers, current => current.getController(IPanelController).open);
    const [issues, setIssues] = useState<ReadonlyArray<IRuleIssue>>([]);

    // a panel is offered exactly where its option is; validation has none and opens only on issues
    const canOffer = (id: PanelId): boolean =>
        id === "validation" || reportViewerService.isOptionShown(id, reportViewerService.getOptionContext(controllers, dataManager), optionRules);

    // read through a ref, so the listeners below see the form and host as they are now without subscribing again
    const canOfferRef = useRef(canOffer);
    canOfferRef.current = canOffer;

    useEffect(() => {
        const open = (id: PanelId): void => {
            if (canOfferRef.current(id)) {
                panel.show(id);
            }
        };

        const listeners = [
            presetSelectorService.onOpenSelector(() => open("presets")),
            reviewService.onTogglePanel(() => {
                if (panel.open === "review" || canOfferRef.current("review")) {
                    panel.toggle("review");
                }
            }),
            violationSelectorService.onOpenSelector(() => open("violations")),
            validationService.onShowIssues(result => {
                setIssues(result);
                // only new issues open the panel; a clean validation never does
                if (result.length > 0) {
                    panel.show("validation");
                }
            })
        ];

        return () => listeners.forEach(listener => listener.remove());
    }, [panel, presetSelectorService, reviewService, validationService, violationSelectorService]);

    const close = useCallback(() => panel.close(), [panel]);

    const contents = (): React.ReactNode => {
        switch (openPanel) {
            case "audit":
                return <AuditContents controllers={controllers} onClose={close} />;
            case "details":
                return <DetailsContents controllers={controllers} onClose={close} onShowHistory={canOffer("audit") ? () => panel.show("audit") : undefined} />;
            case "dictation":
                return <DictationContents controllers={controllers} onClose={close} />;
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
