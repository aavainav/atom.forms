import { createService, Singleton } from "@shrub/core";
import { IActor, IControllerManager, IFieldPlacement, IFormIdentity, FieldModel, FormModel, HiddenFieldModel, PageModel, SectionCollection, SectionCollectionDefinition, SectionModel, TValueType } from "@forms/core";
import { IAuditController } from "@forms/feature-audit";
import { IReviewController, ISuggestion } from "@forms/feature-review";

import { IAssistantController } from "../controllers/assistant-controller";
import { IValidationService } from "./validation";

export const IAssistantService = createService<IAssistantService>("report-editor-assistant-service");

/** Who the assistant's suggestions are by. */
export const assistantActor: IActor = { id: "assistant", name: "Report assistant" };

/** A box on the report as the assistant reads it. */
export interface ITranscriptField {
    /** Names the box in this transcript, for an answer to point back at. */
    readonly key: string;
    /** The box's label, as printed on the form. */
    readonly label: string;
    /** Where it sits: "Unit 2 · Vehicle". */
    readonly location: string;
    /** What it holds as the officer reads it; "" when blank. */
    readonly value: string;
}

/** The report as the officer sees it, box by box, never the host's record. */
export interface IReportTranscript {
    /** Every box the officer can see, in form order. */
    readonly fields: ReadonlyArray<ITranscriptField>;
    /** The form and edition the report is written on. */
    readonly identity: Required<IFormIdentity>;
}

/** Something the rules can't catch, for the supervisor to look at; never holds anything up. */
export interface ICrossCheckFinding {
    /** The keys of the boxes it is about, the main one first; none for the report as a whole. */
    readonly fieldKeys: ReadonlyArray<string>;
    /** What looks wrong, and why, in a sentence or two. */
    readonly message: string;
}

/** The host's assistant, which calls a model on the host's server. */
export interface IReportAssistant {
    /** Reads a submitted report for what its rules can't catch, for the supervisor reviewing it. Rejects when it can't. */
    crossCheck(transcript: IReportTranscript): Promise<ReadonlyArray<ICrossCheckFinding>>;
}

/** A transcript, and the field each of its keys names, which stays with the report editor. */
export interface ITranscribedReport {
    /** The id of the field each key names. */
    readonly fieldIds: ReadonlyMap<string, string>;
    /** What is sent to the assistant. */
    readonly transcript: IReportTranscript;
}

/** Defines a service for having the host's assistant read a report under review. */
export interface IAssistantService {
    /** The host's assistant; none when it gave none. */
    readonly assistant?: IReportAssistant;

    /** Whether the report can be read: the host gave an assistant, and it is a crash report being reviewed. */
    canCrossCheck(form: FormModel<any>): boolean;
    /** Has the assistant read the report and adds what it finds as suggestions, once per submission; nothing for a report it can't read. */
    crossCheck(controllers: IControllerManager): Promise<void>;
    /** Registers the host's assistant; a host calls it as it starts. */
    registerAssistant(assistant: IReportAssistant): void;
    /** Writes the report out as the officer reads it, box by box in form order. */
    transcribe(form: FormModel<any>): ITranscribedReport;
}

@Singleton
export class AssistantService implements IAssistantService {
    private _assistant?: IReportAssistant;

    constructor(@IValidationService private readonly validationService: IValidationService) {
    }

    get assistant(): IReportAssistant | undefined {
        return this._assistant;
    }

    canCrossCheck(form: FormModel<any>): boolean {
        return !!this._assistant && form.type === "crash" && form.mode === "reviewable" && form.status === "inReview";
    }

    async crossCheck(controllers: IControllerManager): Promise<void> {
        const assistant = this._assistant;
        const check = controllers.getController<IAssistantController>(IAssistantController);
        const form = controllers.getFormController().form;

        // "checking" also keeps StrictMode's second effect from sending it twice
        if (!assistant || !this.canCrossCheck(form) || check.status === "checking" || check.status === "done" || this.wasChecked(controllers, form)) {
            return;
        }

        const transcribed = this.transcribe(form);
        check.begin();

        try {
            const findings = await assistant.crossCheck(transcribed.transcript);
            const review = controllers.getController<IReviewController>(IReviewController);

            // approved or rejected while it read: a report out of review takes no suggestions
            if (!this.canCrossCheck(controllers.getFormController().form)) {
                check.reset();
                return;
            }

            const suggestions = findings.map<ISuggestion>(finding => this.toSuggestion(review, finding, transcribed));

            review.suggest(assistantActor, suggestions);
            check.complete(suggestions.length);
        }
        catch {
            check.fail();
        }
    }

    registerAssistant(assistant: IReportAssistant): void {
        this._assistant = assistant;
    }

    transcribe(form: FormModel<any>): ITranscribedReport {
        const pages = new Map<string, PageModel>(form.getPages().map(page => [page.id!, page] as const));
        const fields: Array<ITranscriptField> = [];
        const fieldIds = new Map<string, string>();

        for (const [fieldId, placement] of form.getFieldPlacements()) {
            const page = pages.get(placement.pageId);
            const section = placement.definition.getSectionDefinition();

            // a page's own ids aren't the officer's, and a shared section reads the same on every page
            if (!page || placement.definition.valueType === HiddenFieldModel || (section.isShared && placement.pageOrdinal > 0)) {
                continue;
            }

            const key = `f${fields.length + 1}`;
            const location = this.validationService.describePlace(form, section, placement.pageOrdinal, section instanceof SectionCollectionDefinition ? placement.sectionOrdinal : undefined);

            fields.push({ key, label: placement.definition.label, location, value: this.getField(page, placement).describeValue() ?? "" });
            fieldIds.set(key, fieldId);
        }

        return { fieldIds, transcript: { fields, identity: { name: form.name, version: form.version } } };
    }

    /** The box a placement names, in its row when its section repeats. */
    private getField(page: PageModel, placement: IFieldPlacement): FieldModel<TValueType> {
        const value = page.get<SectionModel | SectionCollection<SectionModel>>(placement.definition.getSectionDefinition());
        const section = value instanceof SectionCollection ? value.getSections<SectionModel>()[placement.sectionOrdinal] : value;

        return section.get<FieldModel<TValueType>>(placement.definition);
    }

    /** Puts a finding on the first of its boxes the transcript knows, or on the report when it names none; keys it made up are ignored. */
    private toSuggestion(review: IReviewController, finding: ICrossCheckFinding, transcribed: ITranscribedReport): ISuggestion {
        const fieldId = finding.fieldKeys.map(key => transcribed.fieldIds.get(key)).find(id => id !== undefined);
        const target = fieldId === undefined ? undefined : review.locateField(fieldId);

        return { target: target ?? { level: "form" }, text: finding.message };
    }

    /** Whether this revision was read already, in this session or another: the audit history says so. */
    private wasChecked(controllers: IControllerManager, form: FormModel<any>): boolean {
        return controllers.getController<IAuditController>(IAuditController).history
            .some(record => record.kind === "cross-check-run" && record.form.revision === (form.revision ?? 0));
    }
}
