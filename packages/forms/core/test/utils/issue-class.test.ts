import { describe, expect, it } from "vitest";

import { getIssueClass } from "../../src/utils/issue-class";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

describe("getIssueClass", () => {
    it("draws an error as invalid and a warning as a warning", () => {
        expect(getIssueClass(RuleIssueSeverity.error)).toBe("is-invalid");
        expect(getIssueClass(RuleIssueSeverity.warning)).toBe("is-warning");
    });

    it("draws nothing for a field without an issue", () => {
        expect(getIssueClass(undefined)).toBe("");
    });
});
