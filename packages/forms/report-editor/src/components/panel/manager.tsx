import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useService } from "@common/react";
import { IResolvedFormCatalogItem } from "@forms/catalog";
import { useControllerManager, useControllerState, FLoadingIndicator, FOffCanvas, IRuleIssue } from "@forms/core";
import { AuditContents } from "@forms/feature-audit";
import { ReviewContents } from "@forms/feature-review";
import { IViolationSelectorService } from "@forms/feature-violations";
import { IModalService } from "@forms/workbench";

import { ValidationContents } from "../validation";
import { DictationContents } from "../dictation";
import { AssistantNotice } from "../review/assistant-notice";
import { CreateReportContents } from "./create-report-contents";
import { DetailsContents } from "./details-contents";
import { IPanelController, SidePanel } from "../../controllers";
import { IFeatureService, IPresetSelectorService, IReportEditorDataManager, IReviewService, IValidationService, ReportEditorOptionRuleOverrides } from "../../services";

/** The violations selector, loaded the first time its panel opens. */
const ViolationsContents = lazy(() => import("@forms/feature-violations").then(module => ({ default: module.ViolationsContents })));

/** The presets panel's contents, loaded only once its panel is first opened. */
const PresetsContents = lazy(() => import("./presets-contents").then(module => ({ default: module.PresetsContents })));

/** What the spinner says while a lazily loaded panel arrives. */
const loadingMessages: Partial<Record<SidePanel, string>> = {
    presets: "Loading presets...",
    violations: "Loading violations..."
};

interface IPanelManagerProps {
    /** The catalog item the form was loaded from; violations resolve against it. */
    readonly catalogItem: IResolvedFormCatalogItem;
    /** Where the presets come from. */
    readonly dataManager?: IReportEditorDataManager<any>;
    /** Reports a panel's failure through the report editor's notifications. */
    readonly onError: (message: string) => void;
    /** The host's changes to the report editor's own rules for its options, which decide its panels too. */
    readonly optionRules?: ReportEditorOptionRuleOverrides;
}

/** The report editor's one side panel, holding only the open panel's contents; mounted at the root, outside the fixed options bar. */
export default function PanelManager({ catalogItem, dataManager, onError, optionRules }: IPanelManagerProps): React.JSX.Element {
    const controllers = useControllerManager();

    const featureService = useService<IFeatureService>(IFeatureService);
    const modalService = useService<IModalService>(IModalService);
    const presetSelectorService = useService<IPresetSelectorService>(IPresetSelectorService);
    const reviewService = useService<IReviewService>(IReviewService);
    const validationService = useService<IValidationService>(IValidationService);
    const violationSelectorService = useService<IViolationSelectorService>(IViolationSelectorService);

    // which panel is open is the form's, so a session snapshot can keep it
    const panel = controllers.getController<IPanelController>(IPanelController);
    const openPanel = useControllerState<IPanelController, SidePanel | undefined>(IPanelController, current => current.open);
    const [issues, setIssues] = useState<ReadonlyArray<IRuleIssue>>([]);

    // a panel is offered exactly where its option is; validation has none and opens only on issues
    const canOffer = (panel: SidePanel): boolean =>
        panel === "validation" || featureService.isOptionShown(panel, featureService.getOptionContext(controllers, dataManager), optionRules);

    // read through a ref, so the listeners below see the form and host as they are now without subscribing again
    const canOfferRef = useRef(canOffer);
    canOfferRef.current = canOffer;

    useEffect(() => {
        const open = (sidePanel: SidePanel): void => {
            if (canOfferRef.current(sidePanel)) {
                panel.show(sidePanel);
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
                return <AuditContents onClose={close} />;
            case "create-report":
                return dataManager && <CreateReportContents dataManager={dataManager} onClose={close} onError={onError} />;
            case "details":
                return <DetailsContents onClose={close} onShowHistory={canOffer("audit") ? () => panel.show("audit") : undefined} />;
            case "dictation":
                return <DictationContents onClose={close} />;
            case "presets":
                return dataManager && <PresetsContents dataManager={dataManager} onClose={close} onError={onError} />;
            case "review":
                return <ReviewContents notice={<AssistantNotice />} onClose={close} showModal={options => modalService.showModal(options)} />;
            case "validation":
                return <ValidationContents issues={issues} onClose={close} />;
            case "violations":
                return <ViolationsContents catalogItem={catalogItem} onClose={close} onError={onError} />;
            default:
                return null;
        }
    };

    return (
        <FOffCanvas id="report-editor-panel" isOpen={openPanel !== undefined} placement="end">
            {/* the violations and presets contents load the first time their panel opens; the spinner holds their place meanwhile */}
            <Suspense fallback={<FLoadingIndicator message={openPanel && loadingMessages[openPanel]} />}>{contents()}</Suspense>
        </FOffCanvas>
    );
}
