import { describe, expect, it } from "vitest";
import { ControllerManager, FieldModel, TValueType } from "@forms/core";
import { IAuditController } from "@forms/feature-audit";
import { IReviewController } from "@forms/feature-review";

import { IAssistantController } from "../../src/controllers/assistant-controller";
import { assistantActor, AssistantService, ICrossCheckFinding } from "../../src/services/assistant";
import { ValidationService } from "../../src/services/validation";
import { fakeAssistant } from "../fixtures/fake-assistant";
import { crashFields, crashSection, passengerFields, passengersSection, reviewingControllers, transcriptControllers, unitPage, unitPageId, vehicleFields, vehicleSection } from "../fixtures/transcript-form";

const service = new AssistantService(new ValidationService());

/** A service holding a fake assistant that answers the findings given. */
function withAssistant(findings: ReadonlyArray<ICrossCheckFinding> = []) {
    const fake = fakeAssistant(findings);
    const assisted = new AssistantService(new ValidationService());
    assisted.registerAssistant(fake.assistant);

    return { ...fake, service: assisted };
}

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

    describe("canCrossCheck", () => {
        it("is true for a crash report under review, once the host gave an assistant", async () => {
            const form = (await reviewingControllers()).getFormController().form;

            expect(withAssistant().service.canCrossCheck(form)).toBe(true);
            expect(service.canCrossCheck(form)).toBe(false);
        });

        it("is false for a report not under review", async () => {
            const form = (await transcriptControllers()).getFormController().form;

            expect(withAssistant().service.canCrossCheck(form)).toBe(false);
            expect(withAssistant().service.canCrossCheck(form.setMode("reviewable").setStatus("approved"))).toBe(false);
        });
    });

    describe("crossCheck", () => {
        it("puts each finding on its box as the assistant's suggestion, and says it is done", async () => {
            const controllers = await reviewingControllers();
            const { crossCheck, service: assisted } = withAssistant([{ fieldKeys: ["f3"], message: "A 2014 vehicle can't be listed as new." }]);
            const review = controllers.getController<IReviewController>(IReviewController);

            await assisted.crossCheck(controllers);

            expect(crossCheck).toHaveBeenCalledWith(assisted.transcribe(controllers.getFormController().form).transcript);
            expect(review.comments).toMatchObject([{
                author: assistantActor,
                isResolved: false,
                source: "assistant",
                target: review.locateField(vehicleFieldId(controllers, "vehicleYear")),
                text: "A 2014 vehicle can't be listed as new."
            }]);
            expect(controllers.getController<IAssistantController>(IAssistantController)).toMatchObject({ status: "done", suggestionCount: 1 });
        });

        it("puts a finding on the report when it names no box the transcript knows", async () => {
            const controllers = await reviewingControllers();
            const { service: assisted } = withAssistant([{ fieldKeys: [], message: "No narrative." }, { fieldKeys: ["f99"], message: "Made up." }]);

            await assisted.crossCheck(controllers);

            expect(controllers.getController<IReviewController>(IReviewController).comments.map(comment => comment.target)).toEqual([{ level: "form" }, { level: "form" }]);
        });

        it("records the reading for the audit, never what it said", async () => {
            const controllers = await reviewingControllers();
            const { service: assisted } = withAssistant([{ fieldKeys: ["f3"], message: "A 2014 vehicle can't be listed as new." }]);

            await assisted.crossCheck(controllers);

            const records = controllers.getController<IAuditController>(IAuditController).session.filter(record => record.kind === "cross-check-run");
            expect(records).toMatchObject([{ kind: "cross-check-run", suggestionCount: 1 }]);
            expect(JSON.stringify(records)).not.toContain("2014");
        });

        it("sends nothing for a report not under review", async () => {
            const controllers = await transcriptControllers();
            const { crossCheck, service: assisted } = withAssistant();

            await assisted.crossCheck(controllers);

            expect(crossCheck).not.toHaveBeenCalled();
        });

        it("reads a report once in a session", async () => {
            const controllers = await reviewingControllers();
            const { crossCheck, service: assisted } = withAssistant();

            await Promise.all([assisted.crossCheck(controllers), assisted.crossCheck(controllers)]);
            await assisted.crossCheck(controllers);

            expect(crossCheck).toHaveBeenCalledTimes(1);
        });

        /** Another supervisor, or the same one coming back, opens it with the history the host kept. */
        it("doesn't read again a revision the audit history says was read", async () => {
            const first = await reviewingControllers();
            const { crossCheck, service: assisted } = withAssistant();
            await assisted.crossCheck(first);

            const second = await reviewingControllers();
            second.getController<IAuditController>(IAuditController).load(first.getController<IAuditController>(IAuditController).session);
            await assisted.crossCheck(second);

            expect(crossCheck).toHaveBeenCalledTimes(1);
        });

        it("says when the assistant couldn't read the report, and reads it when tried again", async () => {
            const controllers = await reviewingControllers();
            const { crossCheck, service: assisted } = withAssistant([{ fieldKeys: [], message: "No narrative." }]);
            const check = controllers.getController<IAssistantController>(IAssistantController);
            crossCheck.mockRejectedValueOnce(new Error("offline"));

            await assisted.crossCheck(controllers);

            expect(check.status).toBe("failed");

            await assisted.crossCheck(controllers);

            expect(check.status).toBe("done");
            expect(controllers.getController<IReviewController>(IReviewController).comments).toHaveLength(1);
        });

        it("adds nothing to a report approved while the assistant read it", async () => {
            const controllers = await reviewingControllers();
            const { crossCheck, service: assisted } = withAssistant();
            let answer!: (findings: ReadonlyArray<ICrossCheckFinding>) => void;
            crossCheck.mockImplementationOnce(() => new Promise(resolve => { answer = resolve; }));

            const reading = assisted.crossCheck(controllers);
            const formController = controllers.getFormController();
            formController.setForm(formController.form.setStatus("approved"));
            answer([{ fieldKeys: [], message: "No narrative." }]);
            await reading;

            expect(controllers.getController<IReviewController>(IReviewController).comments).toEqual([]);
            expect(controllers.getController<IAssistantController>(IAssistantController).status).toBe("idle");
        });
    });
});
