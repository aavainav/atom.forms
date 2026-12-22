import { describe, expect, it, vi } from "vitest";
import { AuditRecord } from "@forms/report-editor";

import { createParentAuditStore } from "../src/parent-audit";

/** A record as the report editor hands one over. */
const record: AuditRecord = { at: 1, form: { id: "form-1", name: "Demo Citation", reportNumber: "DC-2026-0001", revision: 1, version: "1.0" }, id: "record-1", isDiagnostic: false, kind: "saved", role: "author" };

describe("createParentAuditStore", () => {
    it("hands each batch of records to the framing page, on this page's own origin only", async () => {
        // under test the page is unframed, and so its own parent
        const post = vi.spyOn(window.parent, "postMessage").mockImplementation(() => undefined);

        await createParentAuditStore().write([record]);

        expect(post).toHaveBeenCalledWith({ records: [record], type: "audit" }, window.location.origin);
    });
});
