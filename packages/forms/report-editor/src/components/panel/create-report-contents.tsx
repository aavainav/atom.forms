import React, { useState } from "react";
import { useService } from "@common/react";
import {
    useActivePageId,
    useControllerManager,
    useForm,
    IReportPrefill,
    IReportPrefillPerson,
    INavigationController,
    IOptionValue,
    FButton,
    FListGroup,
    FListGroupDetail,
    FListGroupHeading,
    FListGroupItem,
    FOffCanvas,
    FormModel
} from "@forms/core";
import { IModalService, INotificationService } from "@forms/workbench";

import { IReportEditorDataManager, IReportEditorService } from "../../services";

interface ICreateReportContentsProps {
    /** Where the forms a report can be started on come from, and where the new report is kept; without one there are none. */
    readonly dataManager?: IReportEditorDataManager<any>;
    /** Closes the panel the contents are in. */
    readonly onClose: () => void;
    /** Reports a failure through the report editor's notifications. */
    readonly onError: (message: string) => void;
}

/** One line of what the new report will start with. */
interface IPrefillRow {
    readonly label: string;
    readonly value?: string;
}

/** A group of lines, under its heading. */
interface IPrefillGroup {
    readonly title: string;
    readonly rows: ReadonlyArray<IPrefillRow>;
}

/** A coded answer by its name, as the officer reads it; by its code when it has none. */
function describe(option?: IOptionValue): string | undefined {
    return option?.description || option?.value || undefined;
}

/** Joins the parts given, leaving out those not answered. */
function join(parts: ReadonlyArray<string | undefined>, separator = " "): string | undefined {
    return parts.filter(Boolean).join(separator) || undefined;
}

/** A person's lines: who they are, where they live, and their license. */
function personRows(person?: IReportPrefillPerson): Array<IPrefillRow> {
    return [
        { label: "Name", value: join([person?.firstName, person?.middleName, person?.lastName]) },
        { label: "Date of birth", value: person?.dateOfBirth },
        { label: "Address", value: join([person?.address, person?.city, describe(person?.state), person?.zipCode], ", ") },
        { label: "License", value: join([person?.licenseNumber, describe(person?.licenseState), describe(person?.licenseClass)], ", ") },
        { label: "Sex", value: describe(person?.sex) },
        { label: "Race", value: describe(person?.race) }
    ];
}

/** What the new report will start with, grouped as the panel shows it. */
function groupsOf(prefill: IReportPrefill): ReadonlyArray<IPrefillGroup> {
    const { incident, owner, vehicle } = prefill;

    return [
        { title: "Person", rows: personRows(prefill.person) },
        {
            title: "Vehicle",
            rows: [
                { label: "Vehicle", value: join([vehicle?.year ? String(vehicle.year) : undefined, describe(vehicle?.make), describe(vehicle?.model)]) },
                { label: "Plate", value: join([vehicle?.plate, describe(vehicle?.plateState)], ", ") },
                { label: "VIN", value: vehicle?.vin }
            ]
        },
        { title: "Owner", rows: owner ? personRows(owner) : [] },
        {
            title: "Incident",
            rows: [
                { label: "Date", value: join([incident.date, incident.time]) },
                { label: "Location", value: join([incident.location, incident.city, describe(incident.county)], ", ") }
            ]
        }
    ];
}

/** What a report written for one of this report's people would start with, to review before it is created; the report editor builds and numbers it, and the host keeps it. Whoever mounts it supplies the off-canvas around it. */
export function CreateReportContents({ dataManager, onClose, onError }: ICreateReportContentsProps): React.JSX.Element {
    const controllers = useControllerManager();

    const modalService = useService<IModalService>(IModalService);
    const notificationService = useService<INotificationService>(INotificationService);
    const reportEditorService = useService<IReportEditorService>(IReportEditorService);

    const form = useForm<FormModel<any>>(controllers.getFormController());
    const candidates = form.getPrefillCandidates();
    const childForms = dataManager?.childReports?.forms ?? [];

    // starts on the person whose page is showing, else the first
    const activePageId = useActivePageId(controllers.getController<INavigationController>(INavigationController));
    const [chosen, setChosen] = useState<string | undefined>(() => (candidates.find(candidate => candidate.formPageId === activePageId) ?? candidates[0])?.pageId);
    const [chosenForm, setChosenForm] = useState<number>(0);
    const [isCreating, setIsCreating] = useState<boolean>(false);

    // a person removed while the panel is open falls back to the first
    const person = candidates.find(candidate => candidate.pageId === chosen) ?? candidates[0];
    const prefill = person && form.getPrefill(person.pageId);
    const child = childForms[chosenForm] ?? childForms[0];

    // the name as the person was written, else how the panel lists them
    const name = (prefill && join([prefill.person.firstName, prefill.person.lastName])) ?? person?.title;

    // a report never saved has no id that lasts, so the new report would have nothing to link to
    const blocker = form.getIsNew() ? "Save the report first, so the new report can link to it." : undefined;

    const create = async (): Promise<void> => {
        if (!person || !child || !dataManager) {
            return;
        }

        setIsCreating(true);

        try {
            const report = await reportEditorService.createReport(controllers, child, person.pageId, dataManager);
            const number = report.getReportNumber();

            notificationService.showNotification({ type: "success", message: `A ${report.name} for ${name} was created${number ? ` with ${report.getReportNumberTerm()} #${number}` : ""}.` });
            onClose();
        } catch (error) {
            onError(error instanceof Error ? error.message : "The report could not be created.");
            setIsCreating(false);
        }
    };

    const confirm = (): void => {
        if (!prefill || !child || blocker) {
            return;
        }

        modalService.showConfirmModal({
            title: "Report for a person",
            message: `Create a ${child.identity.name} for ${name}?`,
            confirmText: "Create",
            onCancel: async () => {},
            onConfirm: create
        });
    };

    return (
        <>
            <FOffCanvas.Header borderVisibility="visible" onClose={onClose}><h5>Report for a person</h5></FOffCanvas.Header>
            <FOffCanvas.Body>
                <FListGroup>
                    {childForms.length > 1 && (
                        <>
                            <FListGroupHeading>Form</FListGroupHeading>
                            {childForms.map((entry, index) => (
                                <FListGroupItem key={`${entry.identity.name}@${entry.identity.version}`} id={`create-report-form-${index}`} active={entry === child} onClick={() => setChosenForm(index)}>
                                    {entry.identity.name}
                                </FListGroupItem>
                            ))}
                        </>
                    )}

                    <FListGroupHeading>Who for</FListGroupHeading>
                    {candidates.map(candidate => (
                        <FListGroupItem key={candidate.pageId} id={`create-report-person-${candidate.pageId}`} active={candidate.pageId === person?.pageId} onClick={() => setChosen(candidate.pageId)}>
                            {candidate.title}
                        </FListGroupItem>
                    ))}

                    {prefill && groupsOf(prefill).map(group => {
                        const rows = group.rows.filter(row => row.value);

                        return (
                            <React.Fragment key={group.title}>
                                <FListGroupHeading>{group.title}</FListGroupHeading>
                                {rows.map(row => <FListGroupDetail key={row.label} label={row.label}>{row.value}</FListGroupDetail>)}
                                {rows.length === 0 && <FListGroupItem><span className="text-muted fst-italic">Nothing to carry over.</span></FListGroupItem>}
                            </React.Fragment>
                        );
                    })}
                </FListGroup>
            </FOffCanvas.Body>
            <FOffCanvas.Footer borderVisibility="visible" contentAlignment="center" contentJustify="between">
                <span id="create-report-hint" className="small text-muted">{blocker}</span>
                <FButton id="create-report-confirm-button" className="ms-2" variant="primary" type="button" disabled={!prefill || !child || !!blocker || isCreating} text={isCreating ? "Creating..." : "Create"} onClick={confirm} />
            </FOffCanvas.Footer>
        </>
    );
}
