import React, { Fragment, Suspense } from "react";
import { useService } from "@common/react";
import { IResolvedFormCatalogItem } from "@forms/catalog";
import { useControllers, IActor, IControllerManager, FToolbarDivider, FToolbarGroup } from "@forms/core";

import { IModalService, IReportViewerDataManager, IReportViewerOption, IReportViewerService, ReportViewerOptionGroup, ReportViewerOptionRuleOverrides } from "../services";

interface IFormViewerOptionsProps {
    /** The catalog item the form was loaded from; printing/violations options resolve against it. */
    readonly catalogItem: IResolvedFormCatalogItem;
    /** The controllers belonging to the form the options act on. */
    readonly controllers: IControllerManager;
    /** Where the form's data goes when it is saved; the save option is offered only with one. */
    readonly dataManager?: IReportViewerDataManager<any>;
    /** The host's changes to the report viewer's own rules for its options, by option id. */
    readonly optionRules?: ReportViewerOptionRuleOverrides;
    /** Who is using the report, for the options that change it in their name. */
    readonly user?: IActor;

    /** Reports an option's failure through the report viewer's notifications. */
    readonly onError: (message: string) => void;
}

/** The toolbar's groups, left to right. */
const groupOrder: ReadonlyArray<ReportViewerOptionGroup> = ["entry", "checks", "report", "display"];

/** Whether two lists hold the same options, in the same order. */
const sameOptions = (previous: ReadonlyArray<IReportViewerOption>, next: ReadonlyArray<IReportViewerOption>): boolean =>
    previous.length === next.length && previous.every((option, index) => option === next[index]);

/** The options by group, in the toolbar's order, leaving out the groups with none showing. */
const groupOptions = (options: ReadonlyArray<IReportViewerOption>): ReadonlyArray<ReadonlyArray<IReportViewerOption>> =>
    groupOrder.map(group => options.filter(option => option.group === group)).filter(group => group.length > 0);

/** The functionality options on the left of the toolbar, a divider between each group. */
export const ReportViewerOptions = ({ catalogItem, controllers, dataManager, onError, optionRules, user }: IFormViewerOptionsProps): React.JSX.Element => {
    const modalService = useService<IModalService>(IModalService);
    const reportViewerService = useService<IReportViewerService>(IReportViewerService);

    // redrawn only when the options showing change, whichever controller's change decided it
    const options = useControllers(
        controllers,
        current => reportViewerService.getOptions(reportViewerService.getOptionContext(current, dataManager), optionRules),
        sameOptions
    );

    return (
        <FToolbarGroup id="report-viewer-options">
            {groupOptions(options).map((group, index) => (
                <Fragment key={group[0].group}>
                    {index > 0 && <FToolbarDivider />}
                    {group.map(({ id, title, Component }) => (
                        <Suspense key={id} fallback={null}>
                            <Component
                                catalogItem={catalogItem}
                                controllers={controllers}
                                dataManager={dataManager}
                                title={title}
                                tooltipPlacement="bottom"
                                showModal={options => modalService.showModal(options)}
                                onError={onError}
                                user={user}
                            />
                        </Suspense>
                    ))}
                </Fragment>
            ))}
        </FToolbarGroup>
    );
}
