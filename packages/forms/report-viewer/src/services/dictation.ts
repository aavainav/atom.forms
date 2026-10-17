import { ISpeechRecognizer } from "@forms/core";
import { createService, Singleton } from "@shrub/core";

export const IDictationService = createService<IDictationService>("forms-report-viewer-dictation-service");

/** Defines a service that holds what the host hears its officers with, for the report viewer to hand each report. */
export interface IDictationService {
    /** What the host registered; none when it registered none, and then there is no dictation. */
    readonly recognizer?: ISpeechRecognizer;

    /** Registers what hears the officer, replacing one registered before; a host calls it as it starts. */
    registerRecognizer(recognizer: ISpeechRecognizer): void;
}

@Singleton
export class DictationService implements IDictationService {
    private _recognizer?: ISpeechRecognizer;

    get recognizer(): ISpeechRecognizer | undefined {
        return this._recognizer;
    }

    registerRecognizer(recognizer: ISpeechRecognizer): void {
        this._recognizer = recognizer;
    }
}
