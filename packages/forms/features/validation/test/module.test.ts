import { describe, expect, it } from "vitest";
import { createServices } from "@common/testing";

import { ValidationModule } from "../src/module";
import { IValidationService, ValidationService } from "../src/services/validation";

describe("ValidationModule", () => {
    it("registers the service a report is checked through", () => {
        const services = createServices(registration => new ValidationModule().configureServices(registration));

        expect(services.get<IValidationService>(IValidationService)).toBeInstanceOf(ValidationService);
    });
});
