import React from "react";
import { useService } from "@common/react";
import { useControllerManager, useControllers, useControllerState, IDictationController, IFormController, IRulesController, FButton, FIcon, FStatusBarGroup, FTooltip, TooltipPlacement } from "@forms/core";
import { IAuditController } from "@forms/feature-audit";
import { useReviewComments, IReviewController } from "@forms/feature-review";
import { IPanelController } from "@forms/workbench";

import { formatWhen } from "./report-status";
import { IFeatureService, IReportEditorDataManager, IReviewService, IValidationService, ReportEditorOptionRuleOverrides } from "../../services";

interface IReportStateProps {
    /** Where the report is kept, which decides whether review is offered. */
    readonly dataManager?: IReportEditorDataManager<any>;
    /** The host's changes to the report editor's own rules for its options, which decide what this offers too. */
    readonly optionRules?: ReportEditorOptionRuleOverrides;
    /** Where its tooltips open, as the report editor lays the bar out; set once, for every button on it. */
    readonly tooltipPlacement: TooltipPlacement;
}

/** How the report stands right now, at the status bar's end: what dictation hears, when it was saved, its issues and its open comments, with its details and dictation's help where their options are offered. */
export default function ReportState({ dataManager, optionRules, tooltipPlacement }: IReportStateProps): React.JSX.Element {
    const controllers = useControllerManager();

    const featureService = useService<IFeatureService>(IFeatureService);
    const reviewService = useService<IReviewService>(IReviewService);
    const validationService = useService<IValidationService>(IValidationService);

    // offered where its option is, so a host that turns the details off turns this off too
    const isDetailsOffered = useControllers<boolean>(featureService.getOptionDependencies(),
        current => featureService.isOptionShown("details", featureService.getOptionContext(current, dataManager), optionRules));

    // offered where dictation is, and read through the controllers, so the help shows once the recognizer is handed over, which is after the first render
    const isDictationOffered = useControllers<boolean>(featureService.getOptionDependencies(),
        current => featureService.isOptionShown("dictation", featureService.getOptionContext(current, dataManager), optionRules));

    // offered where the review panel is, since the count opens it: crash reports only, and to an author once there is a comment
    const isReviewOffered = useControllers<boolean>(featureService.getOptionDependencies(),
        current => featureService.isOptionShown("review", featureService.getOptionContext(current, dataManager), optionRules));

    // only whether anything is unsaved, so an edit that leaves that as it was draws nothing here
    const isDirty = useControllerState<IFormController, boolean>(IFormController, formController => formController.form.getIsDirty());

    // the last save the audit knows of: what the host held for the report, then what has been done since
    const savedAt = useControllerState<IAuditController, number | undefined>(IAuditController, audit => audit.history.filter(record => record.kind === "saved").at(-1)?.at);

    // the rules' last result, not a live one: running every rule as the officer types costs too much on a large form
    const checkedAt = useControllerState<IRulesController, number | undefined>(IRulesController, rules => rules.checkedAt);
    const issueCount = useControllerState<IRulesController, number>(IRulesController, rules => rules.issueCollection.getIssues().length);

    const isListening = useControllerState<IDictationController, boolean>(IDictationController, dictation => dictation.isListening);
    const heard = useControllerState<IDictationController, string | undefined>(IDictationController, dictation => dictation.heard);
    const message = useControllerState<IDictationController, string | undefined>(IDictationController, dictation => dictation.message);
    const targetLabel = useControllerState<IDictationController, string | undefined>(IDictationController, dictation => dictation.targetLabel);

    const panel = controllers.getController<IPanelController>(IPanelController);
    const review = controllers.getController<IReviewController>(IReviewController);
    useReviewComments(review);

    const saved = isDirty ? "Unsaved changes" : savedAt ? `Saved ${formatWhen(savedAt)}` : "Not saved yet";
    // the icon stands in for the words where they will not fit
    const savedIcon = isDirty ? "pencil-square" : savedAt ? "check2-circle" : "circle";
    const issues = checkedAt === undefined ? "Not checked" : issueCount === 0 ? "No issues" : `${issueCount} issue${issueCount === 1 ? "" : "s"}`;

    return (
        <FStatusBarGroup align="end">
            {isDictationOffered && (
                <FTooltip title="Dictation help" placement={tooltipPlacement}>
                    <FButton id="status-bar-dictation-help" variant="light" size="small" onClick={() => panel.toggle("dictation")}>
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
                <FButton id="status-bar-issues" variant="light" size="small" text={issues} onClick={() => validationService.validate(controllers)} />
            </FTooltip>
            {isReviewOffered && (
                <FTooltip title="Show review comments" placement={tooltipPlacement}>
                    <FButton id="status-bar-review" variant="light" size="small" text={`${review.openCount} open`} onClick={() => reviewService.togglePanel()} />
                </FTooltip>
            )}
            {isDetailsOffered && (
                <FTooltip title="Report details" placement={tooltipPlacement}>
                    <FButton id="status-bar-details" variant="light" size="small" onClick={() => panel.toggle("details")}>
                        <FIcon icon="info-circle" />
                    </FButton>
                </FTooltip>
            )}
        </FStatusBarGroup>
    );
}
