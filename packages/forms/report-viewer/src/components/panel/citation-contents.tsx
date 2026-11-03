import React, { useState } from "react";
import { IAuditController } from "@forms/audit";
import {
    useActivePageId,
    useControllerManager,
    useForm,
    ICitationPrefill,
    ICitationPrefillPerson,
    INavigationController,
    IOptionValue,
    CrashForm,
    FButton,
    FListGroup,
    FListGroupDetail,
    FListGroupHeading,
    FListGroupItem,
    FOffCanvas,
    FormModel
} from "@forms/core";

import { IReportViewerDataManager } from "../../services";

interface ICitationContentsProps {
    /** Where the citation is created. */
    readonly dataManager: IReportViewerDataManager<any>;
    /** Closes the panel the contents are in. */
    readonly onClose: () => void;
    /** Reports the host's refusal through the report viewer's notifications. */
    readonly onError: (message: string) => void;
}

/** One line of what the citation will start with. */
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
function personRows(person?: ICitationPrefillPerson): Array<IPrefillRow> {
    return [
        { label: "Name", value: join([person?.firstName, person?.middleName, person?.lastName]) },
        { label: "Date of birth", value: person?.dateOfBirth },
        { label: "Address", value: join([person?.address, person?.city, describe(person?.state), person?.zipCode], ", ") },
        { label: "License", value: join([person?.licenseNumber, describe(person?.licenseState), describe(person?.licenseClass)], ", ") },
        { label: "Sex", value: describe(person?.sex) },
        { label: "Race", value: describe(person?.race) }
    ];
}

/** What the citation will start with, grouped as the panel shows it. */
function groupsOf(prefill: ICitationPrefill): ReadonlyArray<IPrefillGroup> {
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

/** What a citation written for one of the crash's people would start with, to review before the host creates it. Whoever mounts it supplies the off-canvas around it. */
export function CitationContents({ dataManager, onClose, onError }: ICitationContentsProps): React.JSX.Element {
    const controllers = useControllerManager();

    const form = useForm<FormModel<any>>(controllers.getFormController());
    const crash = form instanceof CrashForm ? form : undefined;
    const candidates = crash?.getCitationCandidates() ?? [];

    // starts on the person whose page is showing, else the first
    const activePageId = useActivePageId(controllers.getController<INavigationController>(INavigationController));
    const [chosen, setChosen] = useState<string | undefined>(() => (candidates.find(candidate => candidate.formPageId === activePageId) ?? candidates[0])?.pageId);
    const [isCreating, setIsCreating] = useState<boolean>(false);

    // a person removed while the panel is open falls back to the first
    const person = candidates.find(candidate => candidate.pageId === chosen) ?? candidates[0];
    const prefill = person && crash?.getCitationPrefill(person.pageId);

    // a report never saved has no id that lasts, so the citation would have nothing to link to
    const blocker = form.getIsNew() ? "Save the report first, so the citation can link to it." : undefined;

    const create = async (): Promise<void> => {
        if (!prefill || !person || blocker || !dataManager.createCitation) {
            return;
        }

        setIsCreating(true);

        try {
            const citation = await dataManager.createCitation(prefill);
            // shown straight away; the host hands it back on the next read
            controllers.getFormController().update({ update: current => current instanceof CrashForm ? current.setLinkedCitations([...current.linkedCitations, citation]) : current });
            controllers.getController<IAuditController>(IAuditController).recordCitationCreated(person.pageId);
            onClose();
        } catch (error) {
            onError(error instanceof Error ? error.message : "The citation could not be created.");
            setIsCreating(false);
        }
    };

    return (
        <>
            <FOffCanvas.Header borderVisibility="visible" onClose={onClose}><h5>Create citation</h5></FOffCanvas.Header>
            <FOffCanvas.Body>
                <FListGroup>
                    <FListGroupHeading>Who for</FListGroupHeading>
                    {candidates.map(candidate => (
                        <FListGroupItem key={candidate.pageId} id={`citation-person-${candidate.pageId}`} active={candidate.pageId === person?.pageId} onClick={() => setChosen(candidate.pageId)}>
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
                <span id="citation-hint" className="small text-muted">{blocker}</span>
                <FButton id="citation-create-button" variant="primary" type="button" disabled={!prefill || !!blocker || isCreating} text={isCreating ? "Creating..." : "Create citation"} onClick={create} />
            </FOffCanvas.Footer>
        </>
    );
}
