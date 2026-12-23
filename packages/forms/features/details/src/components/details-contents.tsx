import React from "react";
import { describeRole, useControllerManager, useControllerState, useForm, IMigrationController, IReportReference, IRulesController, FBadge, FButton, FListGroup, FListGroupDetail, FListGroupHeading, FListGroupItem, FOffCanvas, FormModel } from "@forms/core";
import { IAuditController, AuditRecord } from "@forms/feature-audit";
import { useReviewComments, IReviewController } from "@forms/feature-review";

import { formatWhen, statusVariants } from "./report-status";

/** What whoever renders the contents hands them. */
export interface IDetailsContentsProps {
    /** Whether the identified panel is offered, so the details link only to one that is. */
    readonly isPanelOffered: (id: string) => boolean;
    /** Closes the panel the contents are in. */
    readonly onClose: () => void;
    /** Opens the identified panel in place of this one. */
    readonly showPanel: (id: string) => void;
}

/** The History feature's panel, which the full history opens. */
const historyPanel = "audit";

/** Everything about the report in one place: what it is, what has been done to it, how it was brought forward, and how it stands. Whoever mounts it supplies the off-canvas around it. */
export function DetailsContents({ isPanelOffered, onClose, showPanel }: IDetailsContentsProps): React.JSX.Element {
    const controllers = useControllerManager();

    const form = useForm<FormModel<any>>(controllers.getFormController());
    const reportNumber = form.getReportNumber();

    // the audit's records for this report: what the host held, then what has been done since
    const records = useControllerState<IAuditController, ReadonlyArray<AuditRecord>>(IAuditController, audit => audit.history);
    const created = records.find(record => record.kind === "form-started");
    const lastSaved = records.filter(record => record.kind === "saved").at(-1);

    const checkedAt = useControllerState<IRulesController, number | undefined>(IRulesController, rules => rules.checkedAt);
    const issueCount = useControllerState<IRulesController, number>(IRulesController, rules => rules.issueCollection.getIssues().length);

    const review = controllers.getController<IReviewController>(IReviewController);
    // the assistant's suggestions are a reviewer's notes, not comments on the report
    const reviewerComments = useReviewComments(review).filter(comment => !review.isSuggestion(comment));
    const migration = controllers.getController<IMigrationController>(IMigrationController);

    // the reports linked to this one: the one it was written from, and those written from it, with who each is for
    const candidates = form.getPrefillCandidates();

    const by = (name?: string): string => name ? ` · ${name}` : "";
    const describePerson = (pageId?: string): string => candidates.find(candidate => candidate.pageId === pageId)?.title ?? "A person no longer on the report";
    const describeReport = (reference: IReportReference): string => `${reference.identity.name} · ${reference.reportNumber ?? "not numbered yet"}`;

    return (
        <>
            <FOffCanvas.Header borderVisibility="visible" onClose={onClose}><h5>Report details</h5></FOffCanvas.Header>
            <FOffCanvas.Body>
                <FListGroup>
                    <FListGroupHeading>Report</FListGroupHeading>
                    <FListGroupDetail label="Form">{form.name}</FListGroupDetail>
                    <FListGroupDetail label="Edition">Rev. {form.version}</FListGroupDetail>
                    {reportNumber && <FListGroupDetail label="Number">{reportNumber}</FListGroupDetail>}
                    <FListGroupDetail label="Status"><FBadge variant={statusVariants[form.status]}>{FormModel.describeStatus(form.status)}</FBadge></FListGroupDetail>
                    <FListGroupDetail label="Saved">{form.revision ? `${form.revision} time${form.revision === 1 ? "" : "s"}` : "Not yet"}</FListGroupDetail>

                    <FListGroupHeading>History</FListGroupHeading>
                    {created && <FListGroupDetail label="Created">{formatWhen(created.at)}{by(created.by?.name)}</FListGroupDetail>}
                    {lastSaved && <FListGroupDetail label="Last saved">{formatWhen(lastSaved.at)}{by(lastSaved.by?.name)}</FListGroupDetail>}
                    {form.history.map(entry => (
                        // each step of the workflow, by the title its transition is offered under, and who made it as what
                        <FListGroupDetail key={`${entry.at}:${entry.transition}`} label={form.workflow?.transitions[entry.transition]?.title ?? FormModel.describeStatus(entry.to)}>
                            {formatWhen(entry.at)} · {entry.by.name}, {describeRole(entry.role).toLowerCase()}
                            {entry.note && <span className="f-details__note">“{entry.note}”</span>}
                        </FListGroupDetail>
                    ))}
                    {!created && !lastSaved && form.history.length === 0 && (
                        <FListGroupItem><span className="text-muted fst-italic">Nothing recorded yet.</span></FListGroupItem>
                    )}
                    {isPanelOffered(historyPanel) && (
                        <FListGroupItem>
                            <FButton id="details-full-history" variant="link" size="small" text="Full history" onClick={() => showPanel(historyPanel)} />
                        </FListGroupItem>
                    )}

                    {(form.source || form.linkedReports.length > 0) && (
                        <>
                            <FListGroupHeading>Linked reports</FListGroupHeading>
                            {form.source && <FListGroupDetail label="Written from">{describeReport(form.source)}</FListGroupDetail>}
                            {form.linkedReports.map(report => (
                                <FListGroupDetail key={report.id} label="Written">
                                    {describeReport(report)}
                                    {candidates.length > 0 && <span className="f-details__note">{describePerson(report.pageId)}</span>}
                                </FListGroupDetail>
                            ))}
                        </>
                    )}

                    {migration.isMigrated && (
                        <>
                            <FListGroupHeading>Edition</FListGroupHeading>
                            <FListGroupItem>
                                Brought forward from Rev. {migration.from}
                                <ul className="f-details__changes">{migration.changes.map(change => <li key={change}>{change}</li>)}</ul>
                            </FListGroupItem>
                        </>
                    )}

                    <FListGroupHeading>Checks</FListGroupHeading>
                    <FListGroupDetail label="Issues">{checkedAt === undefined ? "Not checked" : `${issueCount} (last checked ${formatWhen(checkedAt)})`}</FListGroupDetail>
                    {reviewerComments.length > 0 && <FListGroupDetail label="Comments">{review.openCount} open of {reviewerComments.length}</FListGroupDetail>}
                </FListGroup>
            </FOffCanvas.Body>
        </>
    );
}
