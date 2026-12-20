import { describe, expect, it } from "vitest";
import { createServices, fakeConfigurator } from "@common/testing";
import { IAuditDescriptionService, IAuditRecordBase, AuditDescriptionService } from "@forms/feature-audit";
import { ModuleLoader } from "@shrub/core";

import { ReviewModule } from "../src/module";
import { IAssistantService, AssistantService } from "../src/services/assistant";

describe("ReviewModule", () => {
    it("registers the assistant's service", async () => {
        const modules = await ModuleLoader.load({ modules: [ReviewModule] });

        expect(modules.services.get<IAssistantService>(IAssistantService)).toBeInstanceOf(AssistantService);

        await modules.dispose();
    });

    it("words review's records for the audit", () => {
        const descriptions = new AuditDescriptionService();
        const services = createServices(registration => registration.registerInstance(IAuditDescriptionService, descriptions));
        new ReviewModule().configure(fakeConfigurator({ services }));
        const base: IAuditRecordBase = { at: 1, form: { id: "form-1", name: "Fake", revision: 0, version: "1.0" }, id: "record-1", isDiagnostic: false, role: "author" };

        expect(descriptions.describe({ ...base, kind: "comment-added", commentId: "c-1", target: "Plate Number" })).toEqual({ category: "review", title: "Commented", detail: "Plate Number" });
        expect(descriptions.describe({ ...base, kind: "comment-resolved", commentId: "c-1", target: "Plate Number" })?.title).toBe("Resolved a comment");
        expect(descriptions.describe({ ...base, kind: "comment-reopened", commentId: "c-1", target: "Plate Number" })?.title).toBe("Reopened a comment");
        expect(descriptions.describe({ ...base, kind: "cross-check-run", suggestionCount: 1 })).toEqual({ category: "review", title: "The assistant read the report", detail: "1 suggestion" });
        expect(descriptions.describe({ ...base, kind: "cross-check-run", suggestionCount: 3 })?.detail).toBe("3 suggestions");
    });
});
