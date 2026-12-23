import { describe, expect, it } from "vitest";
import { createServices, fakeConfigurator } from "@common/testing";
import { IAuditDescriptionService, IAuditRecordBase, AuditDescriptionService } from "@forms/feature-audit";
import { ModuleLoader } from "@shrub/core";

import { PresetsModule } from "../src/module";
import { IPresetService, PresetService } from "../src/services/preset";

describe("PresetsModule", () => {
    it("registers the preset service", async () => {
        const modules = await ModuleLoader.load({ modules: [PresetsModule] });

        expect(modules.services.get<IPresetService>(IPresetService)).toBeInstanceOf(PresetService);

        await modules.dispose();
    });

    it("words a preset applied for the audit", () => {
        const descriptions = new AuditDescriptionService();
        const services = createServices(registration => registration.registerInstance(IAuditDescriptionService, descriptions));
        new PresetsModule().configure(fakeConfigurator({ services }));
        const base: IAuditRecordBase = { at: 1, form: { id: "form-1", name: "Fake", revision: 0, version: "1.0" }, id: "record-1", isDiagnostic: false, role: "author" };

        expect(descriptions.describe({ ...base, kind: "preset-applied", fields: ["courtName"], preset: "speeding" })).toEqual({ category: "changes", title: "Applied preset speeding", fields: ["courtName"] });
    });
});
