import React from "react";
import { useService } from "@common/react";
import { useControllerManager, useControllerState, IRuleIssue, IRulesController, FListGroup, FListGroupHeading, FOffCanvas, FormModel, RuleIssueCollection, RuleIssueSeverity } from "@forms/core";

import { IValidationService } from "../../services/validation";
import { ValidationErrorEntry } from "./validation-entry";

interface IValidationContentsProps {
    /** Closes the panel the contents are in. */
    readonly onClose: () => void;
}

/** The issues in one place on the form, under one heading. */
interface IIssueGroup {
    readonly heading: string;
    readonly issues: ReadonlyArray<IRuleIssue>;
}

/** Groups the issues by page and section, in the order raised; a repeating page is numbered unless the section is shared, and a row of a section collection is named by its number. */
function toGroups(issues: ReadonlyArray<IRuleIssue>, form: FormModel<any>, validationService: IValidationService): ReadonlyArray<IIssueGroup> {
    const groups = new Map<string, Array<IRuleIssue>>();

    for (const issue of issues) {
        const ordinal = form.getPagesFor(issue.section.getPageDefinition()).findIndex(entry => entry.id === form.getPageIdForIssue(issue));
        const heading = validationService.describePlace(form, issue.section, ordinal >= 0 ? ordinal : undefined, issue.sectionOrdinal);

        groups.set(heading, [...(groups.get(heading) ?? []), issue]);
    }

    return [...groups].map(([heading, members]) => ({ heading, issues: members }));
}

/** Counts the issues of each severity, as the line under the header says it: "12 errors · 1 warning". */
function describeCounts(issues: ReadonlyArray<IRuleIssue>): string {
    const errors = issues.filter(issue => issue.severity === RuleIssueSeverity.error).length;
    const warnings = issues.length - errors;
    const count = (total: number, noun: string): string => `${total} ${noun}${total === 1 ? "" : "s"}`;

    return [errors > 0 ? count(errors, "error") : "", warnings > 0 ? count(warnings, "warning") : ""].filter(Boolean).join(" · ");
}

/** What the validation panel shows: the issues the report's last check found, grouped by the page and section they are in. Whoever mounts it supplies the off-canvas around it. */
export function ValidationContents({ onClose }: IValidationContentsProps): React.JSX.Element {
    const controllers = useControllerManager();
    const validationService = useService<IValidationService>(IValidationService);

    // the report's own check, read as the status bar reads it, so the panel follows the report it is open on
    const checkedAt = useControllerState<IRulesController, number | undefined>(IRulesController, rules => rules.checkedAt);
    const issueCollection = useControllerState<IRulesController, RuleIssueCollection>(IRulesController, rules => rules.issueCollection);

    const form = controllers.getFormController().form;
    const issues = issueCollection.getIssues();

    return (
        <>
            <FOffCanvas.Header borderVisibility="visible" onClose={onClose}><h5>Validation</h5></FOffCanvas.Header>
            <FOffCanvas.Body>
                {issues.length === 0
                    ? <div className="text-muted fst-italic">{checkedAt === undefined ? "This report hasn't been checked yet." : "No validation issues found."}</div>
                    : (
                        <>
                            <p id="validation-summary" className="small text-muted">{describeCounts(issues)}</p>
                            {toGroups(issues, form, validationService).map(({ heading, issues: members }) => (
                                <div className="mb-2" key={heading}>
                                    <FListGroup shadow>
                                        <FListGroupHeading>{heading} ({members.length})</FListGroupHeading>
                                        {members.map((issue, index) => (
                                            <ValidationErrorEntry key={index} issue={issue} />
                                        ))}
                                    </FListGroup>
                                </div>
                            ))}
                        </>
                    )}
            </FOffCanvas.Body>
        </>
    );
}
