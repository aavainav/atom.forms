import { IEvent, IEventListener } from "@common/event-emitter";

import { Controller, ControllerKey, IController } from "./controller";
import { RegisterController } from "./controller-registry";

/** The event a box is sent with what was spoken; a box that takes dictation listens for it on its own element. */
export const dictationEvent = "f-dictation";

/** The mark on a box's element saying it takes dictation, holding the box's field id. */
export const dictationTargetAttribute = "data-dictation-target";

/** What a dictation event carries. */
export interface IDictationEventDetail {
    /** What was spoken; undefined to empty the box. */
    readonly text?: string;

    /** Called by the box with whether the words fit it. */
    respond(isAccepted: Promise<boolean>): void;
}

declare global {
    interface HTMLElementEventMap {
        "f-dictation": CustomEvent<IDictationEventDetail>;
    }
}

/** Hears speech; a host supplies one, and each report's dictation controller decides when it listens. */
export interface ISpeechRecognizer {
    /** Raised with the words heard so far of a phrase still being spoken. */
    readonly onInterim: IEvent<string>;
    /** Raised with a phrase once it has been heard to its end. */
    readonly onPhrase: IEvent<string>;
    /** Raised when it stops listening, asked to or not; with what went wrong when it failed. */
    readonly onStopped: IEvent<string | undefined>;

    start(): void;
    stop(): void;
}

/** Defines a controller that sends what an officer says to the report's last focused box, or moves between boxes on a spoken command. */
export interface IDictationController extends IController {
    /** Whether the host gave a recognizer, without which there is nothing to dictate with. */
    readonly canDictate: boolean;
    /** The words heard so far of the phrase being spoken. */
    readonly heard?: string;
    readonly isListening: boolean;
    /** What the officer should know, such as a phrase that did not fit its box. */
    readonly message?: string;
    /** The field id of the box dictation goes to. */
    readonly targetFieldId?: string;

    /** Takes note of where focus went: a box of this report's becomes the target, and anything else leaves it as it was. */
    focusIn(target: EventTarget | null): void;
    /** Sets what hears the officer; when unset, the report cannot be dictated into, and any listening stops. */
    setRecognizer(recognizer: ISpeechRecognizer | undefined): void;
    start(): void;
    stop(): void;
    toggle(): void;
}

/** What the officer says to move about rather than to fill a box. */
type DictationCommand = "clear" | "next" | "previous" | "stop";

/** How a box took what it was sent; unanswered when it is gone or no longer takes dictation. */
type DictationOutcome = "accepted" | "refused" | "unanswered";

/** The spoken commands, by the words that say them. */
const commands: Readonly<Record<string, DictationCommand>> = {
    "clear field": "clear",
    "next field": "next",
    "previous field": "previous",
    "stop listening": "stop"
};

/** Holds the host's recognizer for the report, where dictation goes, and what it has heard. */
@RegisterController(ControllerKey.dictation)
export class DictationController extends Controller implements IDictationController {
    private recognizer?: ISpeechRecognizer;
    private listeners: Array<IEventListener> = [];
    
    private _heard?: string;
    private _isListening = false;
    private _message?: string;
    private _targetFieldId?: string;

    get canDictate(): boolean {
        return !!this.recognizer;
    }

    get heard(): string | undefined {
        return this._heard;
    }

    get isListening(): boolean {
        return this._isListening;
    }

    get message(): string | undefined {
        return this._message;
    }

    get targetFieldId(): string | undefined {
        return this._targetFieldId;
    }

    focusIn(target: EventTarget | null): void {
        const box = target instanceof Element ? target.closest(`[${dictationTargetAttribute}]`) : null;
        const fieldId = box?.getAttribute(dictationTargetAttribute) ?? undefined;

        // a box of this report's, not another viewer's on the same page
        if (fieldId && this.manager.getFormController().locator.placements.has(fieldId)) {
            this.update(() => {
                this._message = undefined;
                this._targetFieldId = fieldId;
            });
        }
    }

    setRecognizer(recognizer: ISpeechRecognizer | undefined): void {
        this.stop();
        this.listeners.forEach(listener => listener.remove());
        this.recognizer = recognizer;

        // one recognizer serves every report, so each answers it only while it is the one listening
        this.listeners = recognizer ? [
            recognizer.onInterim(heard => this._isListening && this.update(() => { this._heard = heard; })),
            recognizer.onPhrase(phrase => this._isListening && void this.hear(phrase)),
            recognizer.onStopped(message => this._isListening && this.update(() => {
                this._heard = undefined;
                this._isListening = false;
                this._message = message;
            }))
        ] : [];

        // set after the form first renders, so the microphone learns it can show
        this.emitChanged();
    }

    start(): void {
        if (this.recognizer && !this._isListening) {
            this.update(() => {
                this._isListening = true;
                this._message = undefined;
            });
            this.recognizer.start();
        }
    }

    stop(): void {
        if (this.recognizer && this._isListening) {
            this.recognizer.stop();
        }
    }

    toggle(): void {
        if (this._isListening) {
            this.stop();
        } else {
            this.start();
        }
    }

    public dispose(): void {
        this.stop();
        this.listeners.forEach(listener => listener.remove());
        this.listeners = [];
        this.recognizer = undefined;
        this._targetFieldId = undefined;
    }

    /** A phrase heard to its end: a command, or words for the box. */
    private async hear(phrase: string): Promise<void> {
        const text = phrase.trim();
        const command = commands[text.toLowerCase().replace(/[^a-z ]/g, "").trim()];

        this.update(() => { this._heard = undefined; });

        if (command) {
            await this.run(command);
            return;
        }

        const outcome = await this.send(text);

        this.update(() => {
            this._message = outcome === "accepted" ? undefined : outcome === "refused" ? `"${text}" doesn't fit that box.` : "Click a box to dictate into it.";
        });
    }

    /** Focuses the box before or after the target, in page order; the focus makes it the target. */
    private move(step: 1 | -1): void {
        const boxes = Array.from(document.querySelectorAll<HTMLElement>(`[${dictationTargetAttribute}]`));
        const next = boxes[boxes.findIndex(box => box.getAttribute(dictationTargetAttribute) === this._targetFieldId) + step];

        // a select is marked on its wrapper, so its toggle takes the focus
        (next?.matches("input, textarea") ? next : next?.querySelector<HTMLElement>("button"))?.focus();
    }

    private async run(command: DictationCommand): Promise<void> {
        switch (command) {
            case "clear":
                await this.send(undefined);
                break;
            case "next":
                this.move(1);
                break;
            case "previous":
                this.move(-1);
                break;
            case "stop":
                this.stop();
                break;
        }
    }

    /** Sends the target box the words, or undefined to empty it, and waits for its answer. */
    private send(text: string | undefined): Promise<DictationOutcome> {
        const fieldId = this._targetFieldId;
        const box = fieldId && document.querySelector<HTMLElement>(`[${dictationTargetAttribute}="${CSS.escape(fieldId)}"]`);

        if (!box) {
            return Promise.resolve("unanswered");
        }

        return new Promise(resolve => {
            let isAnswered = false;

            box.dispatchEvent(new CustomEvent<IDictationEventDetail>(dictationEvent, {
                detail: {
                    text,
                    respond: isAccepted => {
                        isAnswered = true;
                        isAccepted.then(accepted => resolve(accepted ? "accepted" : "refused"), () => resolve("refused"));
                    }
                }
            }));

            // a box that closed since no longer listens
            if (!isAnswered) {
                resolve("unanswered");
            }
        });
    }

    private update(change: () => void): void {
        change();
        this.emitChanged();
    }
}
