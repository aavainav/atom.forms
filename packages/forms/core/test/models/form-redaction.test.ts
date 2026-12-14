import { beforeEach, describe, expect, it } from "vitest";

import { ControllerManager } from "../../src/controllers/controller-manager";
import { PersonalInformationKind } from "../../src/models/field-definition";
import { createTestForm } from "../fixtures/citation-form";
import { createRedactionForm, driverPage, getBoxes, TestRedactionForm } from "../fixtures/redaction-form";

/** Every kind of personal information a box can hold. */
const allKinds: ReadonlyArray<PersonalInformationKind> = ["address", "insurance", "medical", "narrative", "person", "vehicle"];

describe("redact", () => {
    let form: TestRedactionForm;

    beforeEach(async () => {
        form = await createRedactionForm();
    });

    /** The boxes blacked out on each driver's page, by name. */
    function blackedOut(target: TestRedactionForm): Array<Array<string>> {
        return target.getPagesFor(driverPage).map(page => getBoxes(page).filter(box => box.getIsRedacted()).map(box => box.name));
    }

    it("blacks out the boxes of the kinds given, on every page and row", () => {
        expect(blackedOut(form.redact(["person"]))).toEqual([
            ["first-name", "passenger-name", "passenger-name"],
            ["first-name", "passenger-name", "passenger-name"]
        ]);
        expect(blackedOut(form.redact(["vehicle"]))).toEqual([["plate"], ["plate"]]);
    });

    it("never blacks out a box holding nothing personal, whatever the kinds", () => {
        expect(blackedOut(form.redact(allKinds))).toEqual([
            ["first-name", "plate", "passenger-name", "passenger-name"],
            ["first-name", "plate", "passenger-name", "passenger-name"]
        ]);
    });

    /** A bar says something was withheld, which a box left blank never held. */
    it("leaves a blank box as it is, since it holds nothing to withhold", async () => {
        const withBlanks = await createRedactionForm(["plate-1", "passenger-name-0-1"]);

        expect(blackedOut(withBlanks.redact(allKinds))).toEqual([
            ["first-name", "plate", "passenger-name"],
            ["first-name", "passenger-name", "passenger-name"]
        ]);
    });

    it("draws every box as usual until asked, and again given no kinds", () => {
        expect(blackedOut(form)).toEqual([[], []]);
        expect(blackedOut(form.redact(["person"]).redact([]))).toEqual([[], []]);
    });

    /** What a save, the audit and the dirty check read. */
    it("keeps every value, so its data and whether it has changed read the same", () => {
        const saved = form.clean();
        const redacted = saved.redact(allKinds);

        expect(redacted.extractData()).toEqual(saved.extractData());
        expect(redacted.getIsDirty()).toBe(false);
    });

    /** As the print will swap it in and put it back: every form controller update runs the behaviors, and a new plate clears its year. */
    it("swaps in and back through the form controller, leaving a box that follows a blacked-out one alone", () => {
        const controller = new ControllerManager().loadForm(form);

        controller.setForm(form.redact(["vehicle"]));

        expect(blackedOut(controller.form)).toEqual([["plate"], ["plate"]]);
        expect(controller.form.extractData()).toEqual(form.extractData());

        controller.setForm(form);

        expect(blackedOut(controller.form)).toEqual([[], []]);
        expect(controller.form.extractData()).toEqual(form.extractData());
    });
});

describe("getPersonalInformationKinds", () => {
    it("names the kinds its boxes are tagged with, each once, and none for a form tagging nothing", async () => {
        expect((await createRedactionForm()).getPersonalInformationKinds()).toEqual(["person", "vehicle"]);
        expect((await createTestForm()).getPersonalInformationKinds()).toEqual([]);
    });
});
