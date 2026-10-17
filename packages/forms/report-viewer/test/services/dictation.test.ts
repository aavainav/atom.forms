import { describe, expect, it } from "vitest";

import { DictationService } from "../../src/services/dictation";
import { fakeRecognizer } from "../fixtures/fake-recognizer";

describe("DictationService", () => {
    it("holds no recognizer until the host registers one", () => {
        expect(new DictationService().recognizer).toBeUndefined();
    });

    it("holds the last recognizer the host registered", () => {
        const service = new DictationService();
        const first = fakeRecognizer().recognizer;
        const second = fakeRecognizer().recognizer;

        service.registerRecognizer(first);
        service.registerRecognizer(second);

        expect(service.recognizer).toBe(second);
    });
});
