import { RuleIssueSeverity } from "../validation/rule-issue";

/** The class a control takes for the worst issue on its field: `is-invalid` for an error, `is-warning` for a warning, none otherwise. */
export function getIssueClass(issueSeverity: RuleIssueSeverity | undefined): string {
    switch (issueSeverity) {
        case RuleIssueSeverity.error:
            return "is-invalid";
        case RuleIssueSeverity.warning:
            return "is-warning";
        default:
            return "";
    }
}

/** Whether a control announces itself as invalid: only for an error, since ARIA has no warning. */
export function getIsInvalid(issueSeverity: RuleIssueSeverity | undefined): boolean {
    return issueSeverity === RuleIssueSeverity.error;
}
