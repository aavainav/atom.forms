import React from "react";
import { useService } from "@common/react";
import { useControllerManager, FormModel } from "@forms/core";
import { IChildForm, CreateReportContents } from "@forms/feature-create-report";

import { IReportEditorPanelProps, IReportEditorService } from "../../services";

/** The create-report panel, handed the host's forms and the report editor's way of building a report on one. */
export const CreateReportPanel = ({ dataManager, onClose, onError, onSuccess, showModal }: IReportEditorPanelProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const reportEditorService = useService<IReportEditorService>(IReportEditorService);

    // the report editor builds and numbers it, and the host keeps it
    const createReport = (child: IChildForm, pageId: string): Promise<FormModel<any>> => reportEditorService.createReport(controllers, child, pageId, dataManager);

    return (
        <CreateReportContents
            forms={dataManager?.childReports?.forms ?? []}
            createReport={createReport}
            onClose={onClose}
            onError={onError}
            onSuccess={onSuccess}
            showModal={showModal}
        />
    );
};
