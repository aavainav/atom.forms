import React, { Suspense, useCallback, useEffect, useRef } from "react";
import { useService } from "@common/react";
import { IResolvedFormCatalogItem } from "@forms/catalog";
import { useControllerManager, useControllerState, FLoadingIndicator } from "@forms/core";
import { IViolationSelectorService } from "@forms/feature-violations";
import { IModalService, IPanelController } from "@forms/workbench";

import { IFeatureService, IPresetSelectorService, IReportEditorDataManager, IReviewService, IValidationService, ReportEditorOptionRuleOverrides } from "../../services";

interface IPanelManagerProps {
    /** The catalog item the form was loaded from, handed to the open panel. */
    readonly catalogItem: IResolvedFormCatalogItem;
    /** The host's data manager, handed to the open panel. */
    readonly dataManager?: IReportEditorDataManager<any>;
    /** Reports a panel's failure through the report editor's notifications. */
    readonly onError: (message: string) => void;
    /** The host's changes to the report editor's own rules for its options, which decide its panels too. */
    readonly optionRules?: ReportEditorOptionRuleOverrides;
}

/** What the workbench's side panel holds for the report editor: only the open panel's contents, and the listeners that open one. */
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
    const openPanel = useControllerState<IPanelController, string | undefined>(IPanelController, current => current.open);

    // a panel is offered where its feature's option of the same id is; validation's feature has none, so its panel always is
    const isPanelOffered = (id: string): boolean => featureService.isPanelOffered(id, featureService.getOptionContext(controllers, dataManager), optionRules);

    // read through a ref, so the listeners below see the form and host as they are now without subscribing again
    const isPanelOfferedRef = useRef(isPanelOffered);
    isPanelOfferedRef.current = isPanelOffered;

    // opens a panel only where it is offered
    const showPanel = useCallback((id: string): void => {
        if (isPanelOfferedRef.current(id)) {
            panel.show(id);
        }
    }, [panel]);

    useEffect(() => {
        const listeners = [
            presetSelectorService.onOpenSelector(() => showPanel("presets")),
            reviewService.onTogglePanel(() => {
                if (panel.open === "review" || isPanelOfferedRef.current("review")) {
                    panel.toggle("review");
                }
            }),
            violationSelectorService.onOpenSelector(() => showPanel("violations")),
            validationService.onShowIssues(result => {
                // only new issues open the panel; a clean validation never does
                if (result.length > 0) {
                    panel.show("validation");
                }
            })
        ];

        return () => listeners.forEach(listener => listener.remove());
    }, [panel, presetSelectorService, reviewService, showPanel, validationService, violationSelectorService]);

    const close = useCallback(() => panel.close(), [panel]);

    // only the open panel's contents are mounted, so one closed or replaced starts afresh
    const shown = openPanel === undefined ? undefined : featureService.getPanel(openPanel);

    return (
        // contents loaded lazily, as violations' and presets' are, show the spinner until they arrive
        <Suspense fallback={<FLoadingIndicator message={shown?.loadingMessage} />}>
            {shown && (
                <shown.Component
                    catalogItem={catalogItem}
                    dataManager={dataManager}
                    isPanelOffered={isPanelOffered}
                    onClose={close}
                    onError={onError}
                    showModal={options => modalService.showModal(options)}
                    showPanel={showPanel}
                />
            )}
        </Suspense>
    );
}
