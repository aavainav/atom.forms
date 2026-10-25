import React from "react";
import { IAuditController } from "@forms/audit";
import { useControllerManager, useControllers, useForm, IDictationController, FBadge, FButton, FIcon, FormModel, FTooltip, TooltipPlacement } from "@forms/core";
import { useReviewComments, IReviewController } from "@forms/review";

import { formatWhen, statusVariants } from "./report-status";

interface IStatusBarProps {
    /** Whether the report has review, which is when its open comments are counted. */
    readonly hasReview: boolean;
    /** Where its tooltips open, as the viewer lays the bar out; set once, for every button on it. */
    readonly tooltipPlacement: TooltipPlacement;
    /** Opens the panel with everything about the report; the bar offers it only once it is given. */
    readonly onShowDetails?: () => void;
    /** Opens dictation's help; the button is left out without it. */
    readonly onShowDictationHelp?: () => void;
    /** Runs the rules and shows what they find. */
    readonly onShowIssues: () => void;
    /** Opens the review panel. */
    readonly onShowReview: () => void;
}

/** The line along the bottom of the viewer: what the report is, and how it stands right now. */
export default function StatusBar({ hasReview, tooltipPlacement, onShowDetails, onShowDictationHelp, onShowIssues, onShowReview }: IStatusBarProps): React.JSX.Element {
    const controllers = useControllerManager();

    const form = useForm<FormModel<any>>(controllers.getFormController());
    const reportNumber = form.getReportNumber();

    // the last save the audit knows of: what the host held for the report, then what has been done since
    const savedAt = useControllers<number | undefined>(current => current.getController<IAuditController>(IAuditController).history.filter(record => record.kind === "saved").at(-1)?.at);

    // the rules' last result, not a live one: running every rule as the officer types costs too much on a large form
    const checkedAt = useControllers<number | undefined>(current => current.getRulesController().checkedAt);
    const issueCount = useControllers<number>(current => current.getRulesController().issueCollection.getIssues().length);

    const isListening = useControllers<boolean>(current => current.getController<IDictationController>(IDictationController).isListening);
    const heard = useControllers<string | undefined>(current => current.getController<IDictationController>(IDictationController).heard);
    const message = useControllers<string | undefined>(current => current.getController<IDictationController>(IDictationController).message);
    // the box's own label, from where its field sits on the form
    const targetLabel = useControllers<string | undefined>(current => {
        const fieldId = current.getController<IDictationController>(IDictationController).targetFieldId;
        return fieldId && current.getFormController().locator.placements.get(fieldId)?.definition.label;
    });

    const review = controllers.getController<IReviewController>(IReviewController);
    useReviewComments(review);

    const isDirty = form.getIsDirty();
    const saved = isDirty ? "Unsaved changes" : savedAt ? `Saved ${formatWhen(savedAt)}` : "Not saved yet";
    // the icon stands in for the words where they will not fit
    const savedIcon = isDirty ? "pencil-square" : savedAt ? "check2-circle" : "circle";
    const issues = checkedAt === undefined ? "Not checked" : issueCount === 0 ? "No issues" : `${issueCount} issue${issueCount === 1 ? "" : "s"}`;

    return (
        <footer className="f-status-bar">
            <div className="f-status-bar__identity">
                <span className="f-status-bar__name">{form.name}</span>
                <FBadge variant={statusVariants[form.status]}>{FormModel.describeStatus(form.status)}</FBadge>
                <span className="f-status-bar__edition">Rev. {form.version}</span>
                {reportNumber && <span className="f-status-bar__number">#{reportNumber}</span>}
            </div>
            <div className="f-status-bar__state">
                {onShowDictationHelp && (
                    <FTooltip title="Dictation help" placement={tooltipPlacement}>
                        <FButton id="status-bar-dictation-help" variant="light" size="small" onClick={onShowDictationHelp}>
                            <FIcon icon="question-circle" />
                        </FButton>
                    </FTooltip>
                )}
                {/* kept after a failure, so the officer learns why it stopped */}
                {(isListening || message) && (
                    <span id="status-bar-dictation" className="f-status-bar__dictation" role="status">
                        <FIcon icon="mic-fill" />
                        {targetLabel && !message && <span className="f-status-bar__dictation-target">{targetLabel}:</span>}
                        <span>{heard ?? message ?? "Listening..."}</span>
                    </span>
                )}
                <span className="f-status-bar__saved" title={saved}>
                    <span className="f-status-bar__saved-icon"><FIcon icon={savedIcon} /></span>
                    <span className="f-status-bar__saved-text">{saved}</span>
                </span>
                <FTooltip title="Check the report for issues" placement={tooltipPlacement}>
                    <FButton id="status-bar-issues" variant="light" size="small" text={issues} onClick={onShowIssues} />
                </FTooltip>
                {hasReview && (
                    <FTooltip title="Show review comments" placement={tooltipPlacement}>
                        <FButton id="status-bar-review" variant="light" size="small" text={`${review.openCount} open`} onClick={onShowReview} />
                    </FTooltip>
                )}
                {onShowDetails && (
                    <FTooltip title="Report details" placement={tooltipPlacement}>
                        <FButton id="status-bar-details" variant="light" size="small" onClick={onShowDetails}>
                            <FIcon icon="info-circle" />
                        </FButton>
                    </FTooltip>
                )}
            </div>
        </footer>
    );
}
