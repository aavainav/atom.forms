import { useMemo } from "react";
import { useService } from "@common/react";
import { useFormController, IActor, IControllerManager, ControllerManager, ControllerManagerContext, FormMode, FormModel, ReportRole } from "@forms/core";

import { IInitialForm, IReportEditorService } from "../services";

interface IReportProviderProps {
    /** The report loaded, which a set of controllers is made for. */
    readonly initialForm: IInitialForm;
    /** The mode it is opened in; "editable" leaves it as it came. */
    readonly mode: FormMode;
    /** How the user stands to the report, which the audit stamps on what they do. */
    readonly role: ReportRole;
    /** Who is using the report, whom the audit records and the review comments name. */
    readonly user?: IActor;
}

/** Makes the controllers for a loaded report, puts the report in them, and provides them to everything inside. */
export function ReportProvider({ initialForm, mode, role, user, children }: React.PropsWithChildren<IReportProviderProps>): React.JSX.Element {
    const reportEditorService = useService<IReportEditorService>(IReportEditorService);

    // a new set for each report
    const controllers = useMemo<IControllerManager>(() => new ControllerManager(), [initialForm]);
    const form = useMemo<FormModel<any>>(() => mode === "editable" ? initialForm.form : initialForm.form.setMode(mode), [initialForm, mode]);

    // told before the report goes in, since the audit records its opening as it does: by whom, as what, and how it arrived
    controllers.setUser(user);
    controllers.setRole(role);
    controllers.setArrival(reportEditorService.getArrival(initialForm));

    useFormController<FormModel<any>>(controllers, form);

    return (
        <ControllerManagerContext.Provider value={controllers}>
            {children}
        </ControllerManagerContext.Provider>
    );
}
