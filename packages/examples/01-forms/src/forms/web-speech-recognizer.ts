import { EventEmitter } from "@common/event-emitter";
import { ISpeechRecognizer } from "@forms/core";

/** The browser's recognition object, which TypeScript's DOM types describe the events of but not the object itself. */
interface IBrowserSpeechRecognition {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    onend: (() => void) | null;
    onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
    onresult: ((event: SpeechRecognitionEvent) => void) | null;

    start(): void;
    stop(): void;
}

interface IBrowserSpeechRecognitionConstructor {
    new (): IBrowserSpeechRecognition;
}

declare global {
    interface Window {
        SpeechRecognition?: IBrowserSpeechRecognitionConstructor;
        webkitSpeechRecognition?: IBrowserSpeechRecognitionConstructor;
    }
}

/** The browser's own speech recognition, standing in for the engine an agency would choose; nothing where the browser has none. It sends audio to the browser maker's cloud. */
export function createWebSpeechRecognizer(): ISpeechRecognizer | undefined {
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;

    if (!Recognition) {
        return undefined;
    }

    const interim = new EventEmitter<string>("web-speech-interim");
    const phrase = new EventEmitter<string>("web-speech-phrase");
    const stopped = new EventEmitter<string | undefined>("web-speech-stopped");
    const recognition = new Recognition();
    let isWanted = false;

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = event => {
        for (let index = event.resultIndex; index < event.results.length; index++) {
            const result = event.results[index];
            (result.isFinal ? phrase : interim).emit(result[0].transcript);
        }
    };

    recognition.onerror = event => {
        // a silence is not a failure; the browser ends, and is started again below
        if (event.error === "no-speech") {
            return;
        }

        isWanted = false;
        stopped.emit(event.error === "not-allowed" ? "The microphone was not allowed." : `Speech recognition failed: ${event.error}.`);
    };

    // the browser stops on its own after a pause; it is started again while still wanted
    recognition.onend = () => {
        if (isWanted) {
            recognition.start();
        }
    };

    return {
        onInterim: interim.event,
        onPhrase: phrase.event,
        onStopped: stopped.event,
        start: () => {
            isWanted = true;
            recognition.start();
        },
        stop: () => {
            isWanted = false;
            recognition.stop();
            stopped.emit(undefined);
        }
    };
}
