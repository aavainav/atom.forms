import React from "react";
import { IAuditController, AuditRecord } from "@forms/audit";
import { describeRole, useControllerManager, useControllerState, useForm, IMigrationController, IRulesController, FBadge, FButton, FListGroup, FListGroupHeading, FListGroupItem, FOffCanvas, FormModel } from "@forms/core";
import { useReviewComments, IReviewController } from "@forms/review";

import { formatWhen, statusVariants } from "../status-bar/report-status";

interface IDetailsContentsProps {
    /** Closes the panel the contents are in. */
    readonly onClose: () => void;
    /** Opens the report's full history; the link is left out without it. */
    readonly onShowHistory?: () => void;
}

interface IDetailRowProps {
    /** What the fact is. */
    readonly label: string;
}

/** One fact about the report: what it is, then its value. */
const DetailRow = ({ label, children }: React.PropsWithChildren<IDetailRowProps>): React.JSX.Element => (
    <FListGroupItem>
        <div className="f-details__row">
            <span className="f-details__label">{label}</span>
            <span className="f-details__value">{children}</span>
        </div>
    </FListGroupItem>
);

/** Everything about the report in one place: what it is, what has been done to it, how it was brought forward, and how it stands. Whoever mounts it supplies the off-canvas around it. */
export function DetailsContents({ onClose, onShowHistory }: IDetailsContentsProps): React.JSX.Element {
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
    const comments = useReviewComments(review);
    const migration = controllers.getController<IMigrationController>(IMigrationController);

    const by = (name?: string): string => name ? ` · ${name}` : "";

    return (
        <>
            <FOffCanvas.Header borderVisibility="visible" onClose={onClose}><h5>Report details</h5></FOffCanvas.Header>
            <FOffCanvas.Body>
                <FListGroup>
                    <FListGroupHeading>Report</FListGroupHeading>
                    <DetailRow label="Form">{form.name}</DetailRow>
                    <DetailRow label="Edition">Rev. {form.version}</DetailRow>
                    {reportNumber && <DetailRow label="Number">{reportNumber}</DetailRow>}
                    <DetailRow label="Status"><FBadge variant={statusVariants[form.status]}>{FormModel.describeStatus(form.status)}</FBadge></DetailRow>
                    <DetailRow label="Saved">{form.revision ? `${form.revision} time${form.revision === 1 ? "" : "s"}` : "Not yet"}</DetailRow>

                    <FListGroupHeading>History</FListGroupHeading>
                    {created && <DetailRow label="Created">{formatWhen(created.at)}{by(created.by?.name)}</DetailRow>}
                    {lastSaved && <DetailRow label="Last saved">{formatWhen(lastSaved.at)}{by(lastSaved.by?.name)}</DetailRow>}
                    {form.history.map(entry => (
                        // each step of the workflow, by the title its transition is offered under, and who made it as what
                        <DetailRow key={`${entry.at}:${entry.transition}`} label={form.workflow?.transitions[entry.transition]?.title ?? FormModel.describeStatus(entry.to)}>
                            {formatWhen(entry.at)} · {entry.by.name}, {describeRole(entry.role).toLowerCase()}
                            {entry.note && <span className="f-details__note">“{entry.note}”</span>}
                        </DetailRow>
                    ))}
                    {!created && !lastSaved && form.history.length === 0 && (
                        <FListGroupItem><span className="text-muted fst-italic">Nothing recorded yet.</span></FListGroupItem>
                    )}
                    {onShowHistory && (
                        <FListGroupItem>
                            <FButton id="details-full-history" variant="link" size="small" text="Full history" onClick={onShowHistory} />
                        </FListGroupItem>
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
                    <DetailRow label="Issues">{checkedAt === undefined ? "Not checked" : `${issueCount} (last checked ${formatWhen(checkedAt)})`}</DetailRow>
                    {comments.length > 0 && <DetailRow label="Comments">{review.openCount} open of {comments.length}</DetailRow>}
                </FListGroup>
            </FOffCanvas.Body>
        </>
    );
}
