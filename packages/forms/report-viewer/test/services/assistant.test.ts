import { describe, expect, it } from "vitest";
import { IRuleIssue, ControllerManager, FieldModel, RuleIssueSeverity, TValueType } from "@forms/core";

import { AssistantService } from "../../src/services/assistant";
import { crashFields, crashSection, passengerFields, passengersSection, transcriptControllers, unitPage, unitPageId, vehicleFields, vehicleSection } from "../fixtures/transcript-form";

const service = new AssistantService();

/** Fills the first unit the way its sections would: a crash date, a towed 2014 Ford, and a second passenger. */
function fillFirstUnit(controllers: ControllerManager): void {
    const page = controllers.getFormController().getPageBinding(unitPage, unitPageId(controllers, 0));
    const vehicle = page.getSection(vehicleSection);

    page.getSection(crashSection).setValue(crashFields.crashDate, "03/14/2026");
    vehicle.setValue(vehicleFields.vehicleMake, { description: "FORD", value: "FO" });
    vehicle.setValue(vehicleFields.vehicleYear, 2014);
    vehicle.setValue(vehicleFields.isTowed, true);
    page.getSectionCollection(passengersSection).getSection(1).setValue(passengerFields.passengerName, "Lee");
}

/** The id of one of the first unit's vehicle boxes. */
function vehicleFieldId(controllers: ControllerManager, field: keyof typeof vehicleFields): string {
    const section = controllers.getFormController().getPageBinding(unitPage, unitPageId(controllers, 0)).getSection(vehicleSection).get();
    return section.get<FieldModel<TValueType>>(vehicleFields[field]).id!;
}

/** A rule issue on one of the first unit's vehicle boxes. */
function vehicleIssue(controllers: ControllerManager, field: keyof typeof vehicleFields, message: string, severity: RuleIssueSeverity): IRuleIssue {
    const section = controllers.getFormController().getPageBinding(unitPage, unitPageId(controllers, 0)).getSection(vehicleSection).get();
    return { field: section.get<FieldModel<TValueType>>(vehicleFields[field]), message, section: vehicleSection, severity };
}

describe("AssistantService", () => {
    describe("transcribe", () => {
        it("writes out every box the officer can see, in form order, as the officer reads it", async () => {
            const controllers = await transcriptControllers();
            fillFirstUnit(controllers);

            const { transcript } = service.transcribe(controllers.getFormController().form);

            expect(transcript.fields).toEqual([
                { key: "f1", label: "Crash Date", location: "Unit · Crash", value: "03/14/2026" },
                { key: "f2", label: "Make", location: "Unit · Vehicle", value: "FORD" },
                { key: "f3", label: "Year", location: "Unit · Vehicle", value: "2014" },
                { key: "f4", label: "Towed", location: "Unit · Vehicle", value: "Yes" },
                { key: "f5", label: "Name", location: "Unit · Passengers, Row 1", value: "" },
                { key: "f6", label: "Name", location: "Unit · Passengers, Row 2", value: "LEE" }
            ]);
        });

        it("says which form and edition the report is written on", async () => {
            const controllers = await transcriptControllers();
            const form = controllers.getFormController().form;

            expect(service.transcribe(form).transcript.identity).toEqual({ name: form.name, version: form.version });
        });

        it("leaves out the page's hidden ids", async () => {
            const controllers = await transcriptControllers();

            expect(service.transcribe(controllers.getFormController().form).transcript.fields.map(field => field.label)).not.toContain("Unit Id");
        });

        /** A shared section reads the same on every page, so it is written once; the page's own sections are numbered. */
        it("gives a shared section once, unnumbered, and numbers each unit's own sections", async () => {
            const controllers = await transcriptControllers(2);

            const { transcript } = service.transcribe(controllers.getFormController().form);

            expect(transcript.fields.map(field => `${field.location}: ${field.label}`)).toEqual([
                "Unit · Crash: Crash Date",
                "Unit 1 · Vehicle: Make", "Unit 1 · Vehicle: Year", "Unit 1 · Vehicle: Towed",
                "Unit 1 · Passengers, Row 1: Name", "Unit 1 · Passengers, Row 2: Name",
                "Unit 2 · Vehicle: Make", "Unit 2 · Vehicle: Year", "Unit 2 · Vehicle: Towed",
                "Unit 2 · Passengers, Row 1: Name", "Unit 2 · Passengers, Row 2: Name"
            ]);
        });

        it("keeps the field each key names, for an answer to point back at", async () => {
            const controllers = await transcriptControllers();

            const { fieldIds } = service.transcribe(controllers.getFormController().form);

            expect(fieldIds.get("f2")).toBe(vehicleFieldId(controllers, "vehicleMake"));
            expect(fieldIds.get("f3")).toBe(vehicleFieldId(controllers, "vehicleYear"));
        });
    });

    describe("toTranscriptIssues", () => {
        it("keys each issue by its position, on its box's key, with its severity", async () => {
            const controllers = await transcriptControllers();
            const transcribed = service.transcribe(controllers.getFormController().form);
            const issues = [
                vehicleIssue(controllers, "vehicleYear", "Must be between 1900 and 2027", RuleIssueSeverity.error),
                vehicleIssue(controllers, "vehicleMake", "Usually given", RuleIssueSeverity.warning)
            ];

            expect(service.toTranscriptIssues(issues, transcribed)).toEqual([
                { fieldKey: "f3", key: "i1", message: "Must be between 1900 and 2027", severity: "error" },
                { fieldKey: "f2", key: "i2", message: "Usually given", severity: "warning" }
            ]);
        });

        /** Its key is still its position, so the issues after it point back at the right ones. */
        it("leaves out an issue on a box the transcript leaves out", async () => {
            const controllers = await transcriptControllers();
            const transcribed = service.transcribe(controllers.getFormController().form);
            const issues = [
                vehicleIssue(controllers, "unitId", "Required", RuleIssueSeverity.error),
                vehicleIssue(controllers, "vehicleYear", "Required", RuleIssueSeverity.error)
            ];

            expect(service.toTranscriptIssues(issues, transcribed)).toEqual([{ fieldKey: "f3", key: "i2", message: "Required", severity: "error" }]);
        });
    });
});
