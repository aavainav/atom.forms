import { vi } from "vitest";
import { EventEmitter } from "@common/event-emitter";
import { ISpeechRecognizer } from "@forms/core";

/** Stands in for a host's speech recognizer: it says what it is told it heard. */
export function fakeRecognizer() {
    const interim = new EventEmitter<string>("fake-interim");
    const phrase = new EventEmitter<string>("fake-phrase");
    const stopped = new EventEmitter<string | undefined>("fake-stopped");
    const recognizer: ISpeechRecognizer = {
        onInterim: interim.event,
        onPhrase: phrase.event,
        onStopped: stopped.event,
        start: vi.fn(),
        stop: vi.fn(() => stopped.emit(undefined))
    };

    return {
        fail: (message: string) => stopped.emit(message),
        hear: (text: string) => phrase.emit(text),
        hearing: (text: string) => interim.emit(text),
        recognizer
    };
}
