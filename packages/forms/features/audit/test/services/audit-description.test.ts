import { describe, expect, it } from "vitest";
import { FormStatus } from "@forms/core";

import { IAuditRecordBase } from "../../src/models";
import { AuditDescriptionService } from "../../src/services/audit-description";

// a kind no package describes, standing in for one a package adds and forgets to
declare module "@forms/core" {
    interface IControllerActivityMap {
        "undescribed-thing": Record<never, never>;
    }
}

const base: IAuditRecordBase = { at: 1, form: { id: "form-1", name: "Fake Form", revision: 0, version: "1.0" }, id: "record-1", isDiagnostic: false, role: "author" };

describe("AuditDescriptionService", () => {
    describe("what changed the report", () => {
        it("counts the fields edited, and lists them", () => {
            const service = new AuditDescriptionService();

            expect(service.describe({ ...base, kind: "fields-edited", fields: ["violatorSex"] })).toEqual({ category: "changes", title: "Edited 1 field", fields: ["violatorSex"] });
            expect(service.describe({ ...base, kind: "fields-edited", fields: ["a", "b", "c"] })?.title).toBe("Edited 3 fields");
        });

        it("names the page added or removed, counting from one", () => {
            const service = new AuditDescriptionService();

            expect(service.describe({ ...base, kind: "page-added", fields: [], page: "frontPage", pageOrdinal: 1 })).toMatchObject({ title: "Added a page", detail: "Front page 2" });
            expect(service.describe({ ...base, kind: "page-removed", fields: [], page: "frontPage", pageOrdinal: 0 })).toMatchObject({ title: "Removed a page", detail: "Front page 1" });
        });

        it("names the number released and the page it was on", () => {
            expect(new AuditDescriptionService().describe({ ...base, kind: "number-released", number: "T-42", page: "chargePage", pageOrdinal: 1 })).toEqual({ category: "changes", title: "Released number T-42", detail: "Charge page 2" });
        });

        it("says which edition a report was brought forward from", () => {
            expect(new AuditDescriptionService().describe({ ...base, kind: "report-migrated", from: "2024-07", to: "2026-10" })).toEqual({ category: "changes", title: "Brought forward", detail: "Rev. 2024-07 → Rev. 2026-10" });
        });
    });

    describe("where the report stands", () => {
        it("names a transition by its id in words, with where it moved and the note kept with it", () => {
            const record = { ...base, kind: "workflow-transition", from: "draft", note: "Plate checked.", to: "inReview", transition: "submit" } as const;

            expect(new AuditDescriptionService().describe(record)).toEqual({ category: "workflow", title: "Submit", detail: "Draft → In review", note: "Plate checked." });
        });

        it("names a transition by what its workflow calls it, when the record carries that", () => {
            const record = { ...base, kind: "workflow-transition", from: "draft", title: "Submit for review", to: "inReview", transition: "submit" } as const;

            expect(new AuditDescriptionService().describe(record)?.title).toBe("Submit for review");
        });

        it("says which template a report was started from, when it was", () => {
            const service = new AuditDescriptionService();

            expect(service.describe({ ...base, kind: "form-started", mode: "editable", reason: "new", status: "draft", template: "speeding" })?.detail).toBe("From the speeding template");
            expect(service.describe({ ...base, kind: "form-started", mode: "editable", reason: "open", status: "draft" })?.detail).toBeUndefined();
        });

        it("marks a move that turned the report back or ended it as negative, and one that accepted it as positive", () => {
            const service = new AuditDescriptionService();
            const move = (to: FormStatus) => service.describe({ ...base, kind: "workflow-transition", from: "inReview", to, transition: "decide" })?.tone;

            expect(move("rejected")).toBe("negative");
            expect(move("canceled")).toBe("negative");
            expect(move("voided")).toBe("negative");
            expect(move("approved")).toBe("positive");
            expect(move("issued")).toBe("positive");
            expect(move("draft")).toBeUndefined();
            expect(service.describe({ ...base, kind: "status-changed", from: "issued", to: "voided" })?.tone).toBe("negative");
        });

        it("marks a failed save as negative, and a save as neither", () => {
            const service = new AuditDescriptionService();

            expect(service.describe({ ...base, kind: "save-failed" })?.tone).toBe("negative");
            expect(service.describe({ ...base, kind: "saved" })?.tone).toBeUndefined();
        });
    });

    it("counts the issues a check found, and says when it found none", () => {
        const service = new AuditDescriptionService();

        expect(service.describe({ ...base, kind: "validated", fields: ["plate"], issueCount: 2 })).toEqual({ category: "checks", title: "Checked: 2 issues", fields: ["plate"] });
        expect(service.describe({ ...base, kind: "validated", fields: [], issueCount: 0 })?.title).toBe("Checked: no issues");
    });

    it("files who opened, closed and printed it as activity", () => {
        const service = new AuditDescriptionService();

        expect(service.describe({ ...base, kind: "form-closed", isDirty: true, mode: "editable", status: "draft" })).toEqual({ category: "activity", title: "Closed with unsaved changes" });
        expect(service.describe({ ...base, copyId: "court", copyName: "Court copy", kind: "print-started", layout: "top-down", redacts: [] })).toEqual({ category: "activity", title: "Printed", detail: "Court copy" });
    });

    it("says what a redacted print blacked out", () => {
        expect(new AuditDescriptionService().describe({ ...base, copyId: "public", copyName: "Public copy", kind: "print-started", layout: "top-down", redacts: ["person", "vehicle"] })).toEqual({ category: "activity", title: "Printed", detail: "Public copy, redacted: person, vehicle" });
    });

    it("files a report created from the report as activity, naming its form and no one", () => {
        expect(new AuditDescriptionService().describe({ ...base, kind: "report-created", page: "person-a", reportForm: { name: "S438 Citation", version: "1.0" } })).toEqual({ category: "activity", title: "Created a S438 Citation" });
    });

    /** The History panel leaves these out, but a host's own log of them still reads. */
    it("describes the records kept for troubleshooting", () => {
        const service = new AuditDescriptionService();

        expect(service.describe({ ...base, kind: "layout-changed", from: "paper", to: "wizard" })).toEqual({ category: "activity", title: "Switched to the wizard" });
        expect(service.describe({ ...base, kind: "layout-changed", from: "wizard", to: "paper" })?.title).toBe("Switched to the paper form");
        expect(service.describe({ ...base, kind: "page-focused", page: "frontPage", pageOrdinal: 0 })).toEqual({ category: "activity", title: "Turned to a page", detail: "Front page 1" });
        expect(service.describe({ ...base, kind: "print-ended" })).toEqual({ category: "activity", title: "Left the print" });
        expect(service.describe({ ...base, isDiagnostic: true, key: "lockAdditionalPages", kind: "setting-skipped", reason: "invalid" })).toEqual({ category: "activity", title: "Skipped a form setting", detail: "lockAdditionalPages, invalid" });
        expect(service.describe({ ...base, kind: "step-focused", step: "Vehicle" })).toEqual({ category: "activity", title: "Went to a step", detail: "Vehicle" });
        expect(service.describe({ ...base, kind: "step-focused", entry: "Violation 2", entryStep: "Charge", step: "Violation" })?.detail).toBe("Violation: Violation 2, Charge");
    });

    it("names a kind nobody described in words, as activity, so it still shows", () => {
        expect(new AuditDescriptionService().describe({ ...base, kind: "undescribed-thing" })).toEqual({ category: "activity", title: "Undescribed thing" });
    });

    it("describes a registered kind by its describer", () => {
        const service = new AuditDescriptionService();

        service.register("undescribed-thing", () => ({ category: "review", title: "Described now" }));

        expect(service.describe({ ...base, kind: "undescribed-thing" })).toEqual({ category: "review", title: "Described now" });
    });

    it("throws when a kind is described twice", () => {
        expect(() => new AuditDescriptionService().register("saved", () => undefined)).toThrow('"saved" is already described.');
    });
});
