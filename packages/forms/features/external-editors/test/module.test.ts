import { describe, expect, it } from "vitest";
import { createServices } from "@common/testing";

import { ExternalEditorsModule } from "../src/module";
import { IExternalEditorService, ExternalEditorService } from "../src/services/external-editor";

describe("ExternalEditorsModule", () => {
    it("registers the service that holds the host's editors", () => {
        const services = createServices(registration => new ExternalEditorsModule().configureServices(registration));

        expect(services.get<IExternalEditorService>(IExternalEditorService)).toBeInstanceOf(ExternalEditorService);
    });
});
