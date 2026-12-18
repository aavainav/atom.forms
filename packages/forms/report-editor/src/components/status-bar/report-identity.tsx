import React from "react";
import { useControllerManager, useForm, FBadge, FormModel, FStatusBarGroup } from "@forms/core";

import { statusVariants } from "./report-status";

/** What the report is, at the status bar's start: its form's name, its status, its edition and its number. */
export default function ReportIdentity(): React.JSX.Element {
    const controllers = useControllerManager();

    const form = useForm<FormModel<any>>(controllers.getFormController());
    const reportNumber = form.getReportNumber();

    return (
        <FStatusBarGroup>
            <span className="f-status-bar__name">{form.name}</span>
            <FBadge variant={statusVariants[form.status]}>{FormModel.describeStatus(form.status)}</FBadge>
            <span className="f-status-bar__edition">Rev. {form.version}</span>
            {reportNumber && <span className="f-status-bar__number">#{reportNumber}</span>}
        </FStatusBarGroup>
    );
}
