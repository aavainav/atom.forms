import React, { Suspense } from "react";
import { useService } from "@common/react";
import { IResolvedFormCatalogItem } from "@forms/catalog";
import { useControllers, IActor, IControllerManager } from "@forms/core";

import { IModalService, IReportViewerDataManager, IReportViewerOption, IReportViewerService, ReportViewerOptionRuleOverrides } from "../services";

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

/** Whether two lists hold the same options, in the same order. */
const sameOptions = (previous: ReadonlyArray<IReportViewerOption>, next: ReadonlyArray<IReportViewerOption>): boolean =>
    previous.length === next.length && previous.every((option, index) => option === next[index]);

/** The functionality options rendered at the bottom left of the report viewer, stacked vertically rather than in a row. */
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
        <div id="report-viewer-options" className="d-flex flex-column position-fixed bottom-0 start-0 m-4">
            {options.map(({ id, title, Component }, index) => (
                <div key={id} className={index === 0 ? "" : "mt-2"}>
                    <Suspense fallback={null}>
                        <Component
                            catalogItem={catalogItem}
                            controllers={controllers}
                            dataManager={dataManager}
                            title={title}
                            showModal={options => modalService.showModal(options)}
                            onError={onError}
                            user={user}
                        />
                    </Suspense>
                </div>
            ))}
        </div>
    );
}
