import { fake } from "@common/testing";
import { IRuleIssue, RuleIssueCollection, RuleIssueSeverity, SectionDefinition } from "@forms/core";

/** What a check found: one issue on a title box, of the severity given. */
export function issuesOf(severity: RuleIssueSeverity): RuleIssueCollection {
    const issue: IRuleIssue = { field: { label: "Title", name: "title", value: "" }, message: "Required.", section: fake<SectionDefinition>(SectionDefinition), severity };

    return new RuleIssueCollection([issue]);
}
