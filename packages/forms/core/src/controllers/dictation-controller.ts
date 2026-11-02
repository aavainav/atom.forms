import { IEvent, IEventListener } from "@common/event-emitter";

import { createController, IController, Controller } from "./controller";
import { RegisterController } from "./controller-registry";
import { IFormController } from "./form-controller";
import { INavigationController } from "./navigation-controller";

import { IFieldPlacement } from "../models/field-locator";
import { SectionCollectionDefinition } from "../models/section-collection-definition";

/** Names the dictation controller. */
export const IDictationController = createController<IDictationController>("dictation");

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

/** Opens the dictation help, the host's way; "dictation help" calls it. */
export type OpenDictationHelp = () => void;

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

/** Defines a controller that sends what an officer says to the report's boxes: to a box named in the phrase, or else the last focused; or moves about on a spoken command. */
export interface IDictationController extends IController {
    /** Whether the host gave a recognizer, without which there is nothing to dictate with. */
    readonly canDictate: boolean;
    /** The commands it understands, for help to list. */
    readonly commands: ReadonlyArray<IDictationCommandInfo>;
    /** The words heard so far of the phrase being spoken. */
    readonly heard?: string;
    /** An indicator that the controller is listening for commands. */
    readonly isListening: boolean;
    /** What the officer should know, such as the boxes a phrase filled or one it did not fit. */
    readonly message?: string;
    /** The field id of the box dictation goes to. */
    readonly targetFieldId?: string;
    /** The label of the box dictation goes to, from where its field sits on the form. */
    readonly targetLabel?: string;

    /** Takes note of where focus went: a box of this report's becomes the target, and anything else leaves it as it was. */
    focusIn(target: EventTarget | null): void;
    /** The boxes on the page showing, in form order, each with the names dictation knows it by. */
    getDictationNames(): Array<IDictationName>;
    /** Starts listening. */
    listen(): void;
    /** Sets how its help is opened, for "dictation help"; the report viewer sets it where dictation is offered. */
    setHelpOpener(open: OpenDictationHelp | undefined): void;
    /** Sets what hears the officer; when unset, the report cannot be dictated into, and any listening stops. */
    setRecognizer(recognizer: ISpeechRecognizer | undefined): void;
    /** Stops listening. */
    stopListening(): void;
    /** Starts or stops listening. */
    toggleListening(): void;
}

/** What the officer says to move about rather than to fill a box. */
type DictationCommand = "erase" | "help" | "next" | "nextPage" | "previous" | "previousPage" | "stop";

/** A box as the help names it: its label, and what else dictation calls it. */
export interface IDictationName {
    /** The label as the form shows it. */
    readonly label: string;
    /** Its other names, and its section's name before each, such as ["tag", "passenger date of birth"]. */
    readonly names: ReadonlyArray<string>;
}

/** A spoken command, as the help lists it. */
export interface IDictationCommandInfo {
    /** What it does, such as "Go to the next box". */
    readonly description: string;
    /** What to say, such as "next field". */
    readonly phrase: string;
}

/** A command, by the phrase that says it. */
interface IDictationCommandEntry extends IDictationCommandInfo {
    readonly command: DictationCommand;
}

/** How a box took what it was sent; unanswered when it is gone or no longer takes dictation. */
type DictationOutcome = "accepted" | "refused" | "unanswered";

/** A field the page showing offers by its spoken label. */
interface ISpokenField {
    readonly fieldId: string;
    /** The label as the form shows it, for the status bar. */
    readonly label: string;
    /** The label as words, such as ["plate", "number"] for "Plate #". */
    readonly words: ReadonlyArray<string>;
}

/** Where a label was heard in a phrase. */
interface ILabelStart {
    readonly field: ISpokenField;
    /** The word it starts at. */
    readonly index: number;
}

/** A value spoken for a field, after its label. */
interface ILabelledValue {
    readonly field: ISpokenField;
    readonly text: string;
}

/** The spoken commands, each heard only as a whole phrase, so they never take a value's place. */
const commands: ReadonlyArray<IDictationCommandEntry> = [
    { command: "next", phrase: "next field", description: "Go to the next box" },
    { command: "previous", phrase: "previous field", description: "Go back to the box before" },
    { command: "erase", phrase: "erase field", description: "Empty the box you are in" },
    { command: "nextPage", phrase: "next page", description: "Go to the next page" },
    { command: "previousPage", phrase: "previous page", description: "Go back a page" },
    { command: "help", phrase: "dictation help", description: "Show this help" },
    { command: "stop", phrase: "stop listening", description: "Stop dictating" }
];

/** Numbers as a browser may write them out, read as their digits: "page two", "passenger two". */
const numberWords: ReadonlyMap<string, number> = new Map([
    ["one", 1], ["two", 2], ["three", 3], ["four", 4], ["five", 5], ["six", 6], ["seven", 7], ["eight", 8], ["nine", 9], ["ten", 10],
    ["eleven", 11], ["twelve", 12], ["thirteen", 13], ["fourteen", 14], ["fifteen", 15], ["sixteen", 16], ["seventeen", 17], ["eighteen", 18], ["nineteen", 19], ["twenty", 20]
]);

/** What the dictation controller holds. */
interface IDictationControllerState {
    /** What the recognizer has heard of the phrase so far, or undefined between phrases. */
    readonly heard?: string;
    /** The host's way of opening the dictation help, or undefined when it has none. */
    readonly helpOpener?: OpenDictationHelp;
    /** Whether this report is the one listening. */
    readonly isListening: boolean;
    /** What the status bar says of the last thing heard, or undefined for nothing. */
    readonly message?: string;
    /** The host's recognizer, or undefined when it has none. */
    readonly recognizer?: ISpeechRecognizer;
    /** The box dictation goes to, or undefined until one is focused. */
    readonly targetFieldId?: string;
}

/** Holds the host's recognizer for the report, where dictation goes, and what it has heard. */
@RegisterController(IDictationController, { dependencies: [IFormController, INavigationController] })
export class DictationController extends Controller<IDictationControllerState> implements IDictationController {
    protected readonly initialState: IDictationControllerState = { isListening: false };

    private listeners: Array<IEventListener> = [];
    private navigationListener?: IEventListener;
    /** A page opened by voice, whose first box is focused once it shows. */
    private pendingPageId?: string;

    get canDictate(): boolean {
        return !!this.current.recognizer;
    }

    get commands(): ReadonlyArray<IDictationCommandInfo> {
        return commands;
    }

    get heard(): string | undefined {
        return this.current.heard;
    }

    get isListening(): boolean {
        return this.current.isListening;
    }

    get message(): string | undefined {
        return this.current.message;
    }

    get targetFieldId(): string | undefined {
        return this.current.targetFieldId;
    }

    get targetLabel(): string | undefined {
        const fieldId = this.targetFieldId;
        return fieldId && this.manager.getFormController().locator.placements.get(fieldId)?.definition.label;
    }

    focusIn(target: EventTarget | null): void {
        const box = target instanceof Element ? target.closest(`[${dictationTargetAttribute}]`) : null;
        const fieldId = box?.getAttribute(dictationTargetAttribute) ?? undefined;

        // a box of this report's, not another viewer's on the same page
        if (fieldId && this.manager.getFormController().locator.placements.has(fieldId)) {
            this.setState({ message: undefined, targetFieldId: fieldId });
        }
    }

    getDictationNames(): Array<IDictationName> {
        const pageId = this.manager.getController<INavigationController>(INavigationController).activePageId;
        const locator = this.manager.getFormController().locator;
        const names = new Map<string, IDictationName>();

        for (const fieldId of pageId ? locator.getFieldIds(pageId) : []) {
            const placement = locator.placements.get(fieldId);

            if (!placement?.definition.label) {
                continue;
            }

            const { label } = placement.definition;
            // each named once, though a page may repeat a label in every row; its names gathered from each section it is in, a row's number as #
            const known = names.get(label)?.names ?? [];
            const spoken = this.namesOf(placement, "#").filter(name => name !== label);
            names.set(label, { label, names: [...new Set([...known, ...spoken])] });
        }

        return [...names.values()];
    }

    listen(): void {
        const { recognizer } = this.current;

        if (recognizer && !this.isListening) {
            this.setState({ isListening: true, message: undefined });
            recognizer.start();
        }
    }

    setHelpOpener(helpOpener: OpenDictationHelp | undefined): void {
        this.setState({ helpOpener });
    }

    setRecognizer(recognizer: ISpeechRecognizer | undefined): void {
        this.stopListening();
        this.listeners.forEach(listener => listener.remove());

        // one recognizer serves every report, so each answers it only while it is the one listening
        this.listeners = recognizer ? [
            recognizer.onInterim(heard => this.isListening && this.setState({ heard })),
            recognizer.onPhrase(phrase => this.isListening && void this.hear(phrase)),
            recognizer.onStopped(message => this.isListening && this.setState({ heard: undefined, isListening: false, message }))
        ] : [];

        // set after the form first renders, so the microphone learns it can show
        this.setState({ recognizer });
    }

    stopListening(): void {
        const { recognizer } = this.current;

        if (recognizer && this.isListening) {
            recognizer.stop();
        }
    }

    toggleListening(): void {
        if (this.isListening) {
            this.stopListening();
        } else {
            this.listen();
        }
    }

    public dispose(): void {
        this.stopListening();
        this.listeners.forEach(listener => listener.remove());
        this.listeners = [];
        this.navigationListener?.remove();
        this.navigationListener = undefined;
        this.pendingPageId = undefined;
        // last, so stopping still finds the recognizer
        super.dispose();
    }

    public reset(): void {
        // the recognizer and help stay
        this.stopListening();
        this.pendingPageId = undefined;
        this.setState({ heard: undefined, isListening: false, message: undefined, targetFieldId: undefined });
    }

    public start(): void {
        // a page opened by voice focuses its first open box once it shows, so dictation carries on there
        const navigation = this.manager.getController<INavigationController>(INavigationController);

        this.navigationListener = navigation.onChanged(() => {
            const pageId = navigation.activePageId;

            if (pageId && pageId === this.pendingPageId) {
                this.pendingPageId = undefined;
                // the active page is reported from an effect, so its boxes are in the document a frame later
                requestAnimationFrame(() => this.focusFirstBox(pageId));
            }
        });
    }

    /** Sends each value to its box, in the order spoken: "erase" empties it, nothing ticks a checkbox; the last box filled becomes the target. */
    private async fill(values: ReadonlyArray<ILabelledValue>): Promise<void> {
        const filled: Array<ISpokenField> = [];
        const erased: Array<ISpokenField> = [];
        let refused: ILabelledValue | undefined;

        for (const value of values) {
            const isErase = this.toWords(value.text).join(" ") === "erase";

            if (await this.send(value.field.fieldId, isErase ? undefined : value.text) === "accepted") {
                (isErase ? erased : filled).push(value.field);
            } else {
                refused ??= value;
            }
        }

        const done = [...filled, ...erased];

        this.setState({
            targetFieldId: done.at(-1)?.fieldId ?? this.targetFieldId,
            message: refused
                ? refused.text ? `"${refused.text}" doesn't fit ${refused.field.label}.` : `Say a value after ${refused.field.label}.`
                : [filled.length > 0 && `Filled ${this.listLabels(filled)}.`, erased.length > 0 && `Erased ${this.listLabels(erased)}.`].filter(Boolean).join(" ")
        });
    }

    /** Focuses a box: an input or text area itself, a select by its toggle, as its wrapper is what is marked. */
    private focusBox(box: HTMLElement | undefined): void {
        (box?.matches("input, textarea") ? box : box?.querySelector<HTMLElement>("button"))?.focus();
    }

    /** Focuses the first box on the page that takes dictation, in page order. */
    private focusFirstBox(pageId: string): void {
        const onPage = new Set(this.manager.getFormController().locator.getFieldIds(pageId));
        this.focusBox(Array.from(document.querySelectorAll<HTMLElement>(`[${dictationTargetAttribute}]`))
            .find(box => onPage.has(box.getAttribute(dictationTargetAttribute) ?? "")));
    }

    /** A phrase heard to its end: a command, a page asked for, boxes to erase, values after labels, or words for the box. */
    private async hear(phrase: string): Promise<void> {
        const text = phrase.trim();
        const words = this.toWords(text);
        const command = commands.find(entry => entry.phrase === words.join(" "))?.command;
        const pageNumber = this.readPageNumber(words);

        this.setState({ heard: undefined });

        if (command) {
            await this.run(command);
            return;
        }

        if (pageNumber !== undefined) {
            this.showTab(pageNumber - 1);
            return;
        }

        // "erase first name plate" empties both
        const erasing = words[0] === "erase" ? this.splitByLabels(text.replace(/^\s*erase\b/i, "")) : [];

        if (erasing.length > 0 && erasing.every(value => !value.text)) {
            await this.fill(erasing.map(value => ({ field: value.field, text: "erase" })));
            return;
        }

        // "plate 4471 KD state South Carolina" fills both; a phrase without a label at its start goes to the target
        const labelled = this.splitByLabels(text);

        if (labelled.length > 0) {
            await this.fill(labelled);
            return;
        }

        const outcome = this.targetFieldId ? await this.send(this.targetFieldId, text) : "unanswered";

        this.setState({ message: outcome === "accepted" ? undefined : outcome === "refused" ? `"${text}" doesn't fit that box.` : "Click a box to dictate into it." });
    }

    /** The boxes' labels, as a list for the status bar. */
    private listLabels(fields: ReadonlyArray<ISpokenField>): string {
        return fields.map(field => field.label).join(", ");
    }

    /** Whether two fields share a section instance: the same section, on the same page, in the same row. */
    private isSameSection(a: IFieldPlacement, b: IFieldPlacement): boolean {
        return a.definition.getSectionDefinition() === b.definition.getSectionDefinition() && a.pageId === b.pageId && a.sectionOrdinal === b.sectionOrdinal;
    }

    /**
     * Every name a field is known by: its label unless turned off, its other names, each again after its section's name, and in a list
     * of rows after its row's number too; `rowNumber` is the row's number as spoken, or "#" for the help to stand for any row.
     */
    private namesOf(placement: IFieldPlacement, rowNumber: string = String(placement.sectionOrdinal + 1)): Array<string> {
        const { definition } = placement;
        const names = [...(definition.dictationLabel ? [definition.label] : []), ...definition.dictationNames];
        const section = definition.getSectionDefinition();

        if (!section.dictationName) {
            return names;
        }

        // "sex" and "driver sex"; in a list of rows "passenger 2 sex" too, which reaches its row from anywhere on the page
        const prefixes = section instanceof SectionCollectionDefinition ? [section.dictationName, `${section.dictationName} ${rowNumber}`] : [section.dictationName];
        return [...names, ...prefixes.flatMap(prefix => names.map(name => `${prefix} ${name.toLowerCase()}`))];
    }

    /** What the status bar calls a field: its label, or its first dictation name when its label is not spoken, as that is what the officer said. */
    private spokenLabel(definition: IFieldPlacement["definition"]): string {
        return definition.dictationLabel ? definition.label : definition.dictationNames[0] ?? definition.label;
    }

    /** Offers a field under one of its names: a name another field already has goes to the one in the last target's section, else stays with the first. */
    private offer(byName: Map<string, ISpokenField>, target: IFieldPlacement | undefined, field: ISpokenField, placement: IFieldPlacement): void {
        const key = field.words.join(" ");
        const known = byName.get(key);
        const knownPlacement = known && this.manager.getFormController().locator.placements.get(known.fieldId);
        const isCloser = !!target && this.isSameSection(placement, target) && !(knownPlacement && this.isSameSection(knownPlacement, target));

        if (key && (!known || isCloser)) {
            byName.set(key, field);
        }
    }

    /** Focuses the box before or after the target, in page order; the focus makes it the target. */
    private move(step: 1 | -1): void {
        const boxes = Array.from(document.querySelectorAll<HTMLElement>(`[${dictationTargetAttribute}]`));
        this.focusBox(boxes[boxes.findIndex(box => box.getAttribute(dictationTargetAttribute) === this.targetFieldId) + step]);
    }

    /** "page two", "go to page 2", "open page two": the tab asked for, counting from one; undefined for anything else. */
    private readPageNumber(words: ReadonlyArray<string>): number | undefined {
        const at = words.indexOf("page");
        const lead = words.slice(0, at).join(" ");

        if (at < 0 || at !== words.length - 2 || !["", "go to", "open"].includes(lead)) {
            return undefined;
        }

        // a number word arrives as its digits
        const number = Number(words[at + 1]);
        return Number.isInteger(number) && number > 0 ? number : undefined;
    }

    private async run(command: DictationCommand): Promise<void> {
        const navigation = this.manager.getController<INavigationController>(INavigationController);
        const tab = navigation.activePageId ? navigation.pageIds.indexOf(navigation.activePageId) : -1;

        switch (command) {
            case "erase":
                if (this.targetFieldId) {
                    await this.send(this.targetFieldId, undefined);
                }
                break;
            case "help": {
                const { helpOpener } = this.current;

                if (helpOpener) {
                    helpOpener();
                } else {
                    this.setState({ message: "Help isn't available here." });
                }
                break;
            }
            case "next":
                this.move(1);
                break;
            case "nextPage":
                this.showTab(tab + 1);
                break;
            case "previous":
                this.move(-1);
                break;
            case "previousPage":
                this.showTab(tab - 1);
                break;
            case "stop":
                this.stopListening();
                break;
        }
    }

    /** Sends a box the words, or undefined to empty it, and waits for its answer. */
    private send(fieldId: string, text: string | undefined): Promise<DictationOutcome> {
        const box = document.querySelector<HTMLElement>(`[${dictationTargetAttribute}="${CSS.escape(fieldId)}"]`);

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

    /** Shows the tab at the position, counting from zero, and focuses its first open box once it shows. */
    private showTab(position: number): void {
        const pageId = this.manager.getController<INavigationController>(INavigationController).pageIds[position];

        this.setState({ message: pageId ? undefined : `There is no page ${position + 1}.` });

        if (pageId) {
            this.pendingPageId = pageId;
            this.manager.getController<INavigationController>(INavigationController).goTo({ pageId });
        }
    }

    /** The fields the page showing offers by label: the marked boxes on it, a repeated label kept for the last target's section, else for the first in form order. */
    private spokenFields(): Array<ISpokenField> {
        const pageId = this.manager.getController<INavigationController>(INavigationController).activePageId;

        if (!pageId) {
            return [];
        }

        const locator = this.manager.getFormController().locator;
        const target = this.targetFieldId ? locator.placements.get(this.targetFieldId) : undefined;
        const marked = new Set(Array.from(document.querySelectorAll(`[${dictationTargetAttribute}]`), box => box.getAttribute(dictationTargetAttribute)));
        const byName = new Map<string, ISpokenField>();

        for (const fieldId of locator.getFieldIds(pageId)) {
            const placement = locator.placements.get(fieldId);

            if (!placement || !marked.has(fieldId)) {
                continue;
            }

            for (const name of this.namesOf(placement)) {
                this.offer(byName, target, { fieldId, label: this.spokenLabel(placement.definition), words: this.toWords(name) }, placement);
            }
        }

        // the longest first, so "plate state" is taken before "plate"
        return [...byName.values()].sort((a, b) => b.words.length - a.words.length);
    }

    /** Splits a phrase at the labels in it, each value running to the next label; none when it does not start with one. */
    private splitByLabels(text: string): Array<ILabelledValue> {
        const fields = this.spokenFields();
        const spoken = text.split(/\s+/).filter(Boolean);
        // each spoken word as a label's words read, so "Plate #" and "plate number" meet
        const read = spoken.map(word => this.toWords(word).join(" "));
        const starts: Array<ILabelStart> = [];

        for (let index = 0; index < read.length;) {
            const field = fields.find(candidate => candidate.words.every((word, offset) => read[index + offset] === word));

            if (field) {
                starts.push({ field, index });
                index += field.words.length;
            } else if (starts.length === 0) {
                return [];
            } else {
                index++;
            }
        }

        // a label with nothing after it is kept, so the officer is asked for its value
        return starts.map((start, position) => ({ field: start.field, text: spoken.slice(start.index + start.field.words.length, starts[position + 1]?.index).join(" ") }));
    }

    /** Lower case words, punctuation dropped, # read as "number" and a number word as its digits, so "Plate #." reads as ["plate", "number"] and "passenger two" as ["passenger", "2"]. */
    private toWords(text: string): Array<string> {
        return text.toLowerCase().replace(/#/g, " number ").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean)
            .map(word => String(numberWords.get(word) ?? word));
    }
}
