import React, { Suspense, useCallback } from "react";
import { useService } from "@common/react";
import { IResolvedFormCatalogItem } from "@forms/catalog";
import { useControllerManager, useControllerState, IPanelController, FLoadingIndicator } from "@forms/core";
import { IModalService } from "@forms/workbench";

import { IFeatureService, IReportBundle, IReportEditorDataManager, IReportEditorService, ReportEditorOptionRuleOverrides } from "../../services";

interface IPanelManagerProps {
    /** The catalog item the form was loaded from, handed to the open panel. */
    readonly catalogItem: IResolvedFormCatalogItem;
    /** The host's data manager, handed to the open panel. */
    readonly dataManager?: IReportEditorDataManager<any>;
    /** Reports a panel's failure through the report editor's notifications. */
    readonly onError: (message: string) => void;
    /** Tells the user a panel did as asked, through the report editor's notifications. */
    readonly onSuccess: (message: string) => void;
    /** The host's changes to the report editor's own rules for its options, which decide its panels too. */
    readonly optionRules?: ReportEditorOptionRuleOverrides;
}

/** What the workbench's side panel holds for the report editor: only the open panel's contents. */
export default function PanelManager({ catalogItem, dataManager, onError, onSuccess, optionRules }: IPanelManagerProps): React.JSX.Element {
    const controllers = useControllerManager();

    const featureService = useService<IFeatureService>(IFeatureService);
    const modalService = useService<IModalService>(IModalService);
    const reportEditorService = useService<IReportEditorService>(IReportEditorService);

    // the form controller replaces the model on every edit, so the bundle is gathered when asked for
    const getBundle = (): IReportBundle => reportEditorService.getBundle(controllers.getFormController().form, controllers);

    // which panel is open is the form's, so a session snapshot can keep it
    const panel = controllers.getController<IPanelController>(IPanelController);
    const openPanel = useControllerState<IPanelController, string | undefined>(IPanelController, current => current.open);

    // a panel is offered where its feature's option of the same id is; validation's feature has none, so its panel always is
    const isPanelOffered = (id: string): boolean => featureService.isPanelOffered(id, featureService.getOptionContext(controllers, dataManager), optionRules);

    // for a panel that leads to another, as the details lead to the full history; only where that one is offered
    const showPanel = (id: string): void => {
        if (isPanelOffered(id)) {
            panel.show(id);
        }
    };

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
                    getBundle={getBundle}
                    isPanelOffered={isPanelOffered}
                    onClose={close}
                    onError={onError}
                    onSuccess={onSuccess}
                    showModal={options => modalService.showModal(options)}
                    showPanel={showPanel}
                />
            )}
        </Suspense>
    );
}
