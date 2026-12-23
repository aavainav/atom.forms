import { describe, expect, it } from "vitest";
import { createServices } from "@common/testing";

import { DictationModule } from "../src/module";
import { IDictationService, DictationService } from "../src/services/dictation";

describe("DictationModule", () => {
    it("registers the service that holds the host's recognizer", () => {
        const services = createServices(registration => new DictationModule().configureServices(registration));

        expect(services.get<IDictationService>(IDictationService)).toBeInstanceOf(DictationService);
    });
});
