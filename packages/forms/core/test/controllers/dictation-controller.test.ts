// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventEmitter } from "@common/event-emitter";
import { settle } from "@common/testing";

import { ControllerManager } from "../../src/controllers/controller-manager";
import { dictationEvent, dictationTargetAttribute } from "../../src/controllers/dictation-controller";
import { createTestForm } from "../fixtures/citation-form";

/** Stands in for a host's recognizer: it says what it is told it heard. */
function fakeRecognizer() {
    const interim = new EventEmitter<string>("fake-interim");
    const phrase = new EventEmitter<string>("fake-phrase");
    const stopped = new EventEmitter<string | undefined>("fake-stopped");
    const recognizer = {
        onInterim: interim.event,
        onPhrase: phrase.event,
        onStopped: stopped.event,
        start: vi.fn(),
        stop: vi.fn(() => stopped.emit(undefined))
    };

    return {
        fail: (message: string) => stopped.emit(message),
        hear: async (text: string) => {
            phrase.emit(text);
            await settle();
        },
        hearing: (text: string) => interim.emit(text),
        recognizer
    };
}

/** A box as the controller sees one: marked with its field id, and answering what it is sent. */
function addBox(fieldId: string, answer: (text: string | undefined) => boolean = () => true): HTMLInputElement {
    const box = document.createElement("input");
    box.setAttribute(dictationTargetAttribute, fieldId);
    box.addEventListener(dictationEvent, event => event.detail.respond(Promise.resolve(answer(event.detail.text))));
    document.body.append(box);

    return box;
}

/** A report with the fake recognizer set, its focus reported as the report viewer reports it. */
async function setup() {
    const manager = new ControllerManager();
    manager.loadForm(await createTestForm());

    const dictation = manager.getDictationController();
    const fake = fakeRecognizer();
    dictation.setRecognizer(fake.recognizer);

    const onFocusIn = (event: FocusEvent): void => dictation.focusIn(event.target);
    document.addEventListener("focusin", onFocusIn);
    focusListeners.push(onFocusIn);

    return { dictation, fake, fieldIds: [...manager.getFormController().locator.placements.keys()], manager };
}

const focusListeners: Array<(event: FocusEvent) => void> = [];

afterEach(() => {
    focusListeners.splice(0).forEach(listener => document.removeEventListener("focusin", listener));
    document.body.innerHTML = "";
});

describe("DictationController", () => {
    it("has nothing to dictate with until the host gives a recognizer, and says so when it does", () => {
        const dictation = new ControllerManager().getDictationController();
        const changed = vi.fn();
        dictation.onChanged(changed);

        expect(dictation.canDictate).toBe(false);

        dictation.setRecognizer(fakeRecognizer().recognizer);

        expect(dictation.canDictate).toBe(true);
        expect(changed).toHaveBeenCalled();
    });

    describe("its target", () => {
        it("is the box of the report's last focused", async () => {
            const { dictation, fieldIds } = await setup();

            addBox(fieldIds[0]).focus();

            expect(dictation.targetFieldId).toBe(fieldIds[0]);
        });

        it("stays when focus moves to something that is not a box, such as the microphone", async () => {
            const { dictation, fieldIds } = await setup();
            const button = document.body.appendChild(document.createElement("button"));

            addBox(fieldIds[0]).focus();
            button.focus();

            expect(dictation.targetFieldId).toBe(fieldIds[0]);
        });

        it("is never a box of another report's", async () => {
            const { dictation } = await setup();

            addBox("another-report-field").focus();

            expect(dictation.targetFieldId).toBeUndefined();
        });
    });

    describe("listening", () => {
        it("starts and stops the recognizer", async () => {
            const { dictation, fake } = await setup();

            dictation.toggle();
            expect(dictation.isListening).toBe(true);
            expect(fake.recognizer.start).toHaveBeenCalledOnce();

            dictation.toggle();
            expect(dictation.isListening).toBe(false);
            expect(fake.recognizer.stop).toHaveBeenCalledOnce();
        });

        it("keeps the words heard so far of a phrase still being spoken", async () => {
            const { dictation, fake } = await setup();
            dictation.start();

            fake.hearing("four four");

            expect(dictation.heard).toBe("four four");
        });

        it("says what went wrong when the recognizer fails", async () => {
            const { dictation, fake } = await setup();
            dictation.start();

            fake.fail("The microphone was not allowed.");

            expect(dictation.isListening).toBe(false);
            expect(dictation.message).toBe("The microphone was not allowed.");
        });
    });

    describe("a phrase", () => {
        it("goes to the target box", async () => {
            const { dictation, fake, fieldIds } = await setup();
            const answer = vi.fn(() => true);
            addBox(fieldIds[0], answer).focus();
            dictation.start();

            await fake.hear(" 4471 KD ");

            expect(answer).toHaveBeenCalledWith("4471 KD");
            expect(dictation.message).toBeUndefined();
            expect(dictation.heard).toBeUndefined();
        });

        it("that the box refuses is said not to fit", async () => {
            const { dictation, fake, fieldIds } = await setup();
            addBox(fieldIds[0], () => false).focus();
            dictation.start();

            await fake.hear("banana");

            expect(dictation.message).toBe("\"banana\" doesn't fit that box.");
        });

        it("asks for a box when there is none, or the one there was is gone", async () => {
            const { dictation, fake, fieldIds } = await setup();
            dictation.start();

            await fake.hear("hello");
            expect(dictation.message).toBe("Click a box to dictate into it.");

            const box = addBox(fieldIds[0]);
            box.focus();
            box.remove();

            await fake.hear("hello");
            expect(dictation.message).toBe("Click a box to dictate into it.");
        });
    });

    describe("the spoken commands", () => {
        it("empties the target box on \"clear field\"", async () => {
            const { dictation, fake, fieldIds } = await setup();
            const answer = vi.fn(() => true);
            addBox(fieldIds[0], answer).focus();
            dictation.start();

            await fake.hear("Clear field.");

            expect(answer).toHaveBeenCalledWith(undefined);
        });

        it("moves to the next and previous box on \"next field\" and \"previous field\", a select by its toggle", async () => {
            const { dictation, fake, fieldIds } = await setup();
            const first = addBox(fieldIds[0]);
            const select = document.body.appendChild(document.createElement("div"));
            select.setAttribute(dictationTargetAttribute, fieldIds[1]);
            const toggle = select.appendChild(document.createElement("button"));
            first.focus();
            dictation.start();

            await fake.hear("next field");
            expect(document.activeElement).toBe(toggle);
            expect(dictation.targetFieldId).toBe(fieldIds[1]);

            await fake.hear("previous field");
            expect(document.activeElement).toBe(first);
            expect(dictation.targetFieldId).toBe(fieldIds[0]);
        });

        it("stops listening on \"stop listening\"", async () => {
            const { dictation, fake } = await setup();
            dictation.start();

            await fake.hear("stop listening");

            expect(dictation.isListening).toBe(false);
        });
    });

    it("leaves a phrase to the report that is listening, when two share a recognizer", async () => {
        const { dictation, fake, fieldIds } = await setup();
        const other = new ControllerManager().getDictationController();
        other.setRecognizer(fake.recognizer);
        const answer = vi.fn(() => true);
        addBox(fieldIds[0], answer).focus();
        dictation.start();

        await fake.hear("hello");

        expect(answer).toHaveBeenCalledOnce();
        expect(other.message).toBeUndefined();
    });

    it("stops listening when its recognizer is taken away, or it is disposed", async () => {
        const { dictation, fake } = await setup();

        dictation.start();
        dictation.setRecognizer(undefined);
        expect(fake.recognizer.stop).toHaveBeenCalledOnce();
        expect(dictation.canDictate).toBe(false);

        dictation.setRecognizer(fake.recognizer);
        dictation.start();
        dictation.dispose();
        expect(fake.recognizer.stop).toHaveBeenCalledTimes(2);
    });
});
