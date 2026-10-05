import { describe, expect, it } from "vitest";

import { describeRole } from "../../src/models/report-role";

describe("describeRole", () => {
    it.each([["author", "Author"], ["reviewer", "Reviewer"], ["viewer", "Viewer"]] as const)("names %s as %s", (role, name) => {
        expect(describeRole(role)).toBe(name);
    });
});
