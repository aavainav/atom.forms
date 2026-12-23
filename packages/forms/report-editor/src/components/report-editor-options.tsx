import React, { Fragment, Suspense } from "react";
import { useService } from "@common/react";
import { IResolvedFormCatalogItem } from "@forms/catalog";
import { useControllerManager, useControllers, IActor, FToolbarDivider, FToolbarGroup } from "@forms/core";
import { IModalService } from "@forms/workbench";

import { IFeatureService, IReportBundle, IReportEditorDataManager, IReportEditorOption, IReportEditorService, ReportEditorOptionGroup, ReportEditorOptionRuleOverrides } from "../services";

interface IReportEditorOptionsProps {
    /** The catalog item the form was loaded from; the violations option resolves against it. */
    readonly catalogItem: IResolvedFormCatalogItem;
    /** Where the form's data goes when it is saved; the save option is offered only with one. */
    readonly dataManager?: IReportEditorDataManager<any>;
    /** The host's changes to the report editor's own rules for its options, by option id. */
    readonly optionRules?: ReportEditorOptionRuleOverrides;
    /** Who is using the report, for the options that change it in their name. */
    readonly user?: IActor;

    /** Reports an option's failure through the report editor's notifications. */
    readonly onError: (message: string) => void;
    /** Tells the user an option did as asked, through the report editor's notifications. */
    readonly onSuccess: (message: string) => void;
}

/** The toolbar's groups, left to right. */
const groupOrder: ReadonlyArray<ReportEditorOptionGroup> = ["entry", "checks", "report", "display"];

/** Whether two lists hold the same options, in the same order. */
const sameOptions = (previous: ReadonlyArray<IReportEditorOption>, next: ReadonlyArray<IReportEditorOption>): boolean =>
    previous.length === next.length && previous.every((option, index) => option === next[index]);

/** The options by group, in the toolbar's order, leaving out the groups with none showing. */
const groupOptions = (options: ReadonlyArray<IReportEditorOption>): ReadonlyArray<ReadonlyArray<IReportEditorOption>> =>
    groupOrder.map(group => options.filter(option => option.group === group)).filter(group => group.length > 0);

/** The functionality options on the left of the toolbar, a divider between each group. */
export const ReportEditorOptions = ({ catalogItem, dataManager, onError, onSuccess, optionRules, user }: IReportEditorOptionsProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const featureService = useService<IFeatureService>(IFeatureService);
    const modalService = useService<IModalService>(IModalService);
    const reportEditorService = useService<IReportEditorService>(IReportEditorService);

    // the form controller replaces the model on every edit, so the bundle is gathered when asked for
    const getBundle = (): IReportBundle => reportEditorService.getBundle(controllers.getFormController().form, controllers);

    // redrawn only when the options showing change, whichever controller's change decided it
    const options = useControllers<Array<IReportEditorOption>>(featureService.getOptionDependencies(),
        current => featureService.getOptions(featureService.getOptionContext(current, dataManager), optionRules),
        sameOptions
    );

    return (
        <FToolbarGroup id="report-editor-options">
            {groupOptions(options).map((group, index) => (
                <Fragment key={group[0].group}>
                    {index > 0 && <FToolbarDivider />}
                    {group.map(({ id, title, Component }) => (
                        <Suspense key={id} fallback={null}>
                            <Component
                                catalogItem={catalogItem}
                                dataManager={dataManager}
                                getBundle={getBundle}
                                title={title}
                                tooltipPlacement="bottom"
                                showModal={options => modalService.showModal(options)}
                                onError={onError}
                                onSuccess={onSuccess}
                                user={user}
                            />
                        </Suspense>
                    ))}
                </Fragment>
            ))}
        </FToolbarGroup>
    );
};
