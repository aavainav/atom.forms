import { createService, Singleton } from "@shrub/core";
import { IFieldPlacement, IFormIdentity, IRuleIssue, FieldModel, FormModel, HiddenFieldModel, PageModel, RuleIssueSeverity, SectionCollection, SectionCollectionDefinition, SectionModel, TValueType } from "@forms/core";

export const IAssistantService = createService<IAssistantService>("report-viewer-assistant-service");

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

/** A rule issue in the transcript's terms. */
export interface ITranscriptIssue {
    /** The key of the box it is on. */
    readonly fieldKey: string;
    /** Names the issue in this request, for its help to point back at. */
    readonly key: string;
    /** What the rule says, as the validation panel shows it. */
    readonly message: string;
    /** Whether it stops the report moving on, or only warns. */
    readonly severity: "error" | "warning";
}

/** Something the rules can't catch, for the officer to look at; never blocks anything. */
export interface ICrossCheckFinding {
    /** The keys of the boxes it is about; none for the report as a whole. */
    readonly fieldKeys: ReadonlyArray<string>;
    /** What looks wrong, and why, in a sentence or two. */
    readonly message: string;
}

/** One rule issue explained. */
export interface IIssueHelp {
    /** What the rule wants, in plain words, for this report. */
    readonly explanation: string;
    /** The key of the issue it explains. */
    readonly issueKey: string;
    /** A value that would satisfy it, when the report makes one clear. */
    readonly suggestion?: string;
}

/** What a cross-check answers. */
export interface ICrossCheckResult {
    /** What the rules can't catch, for the "Worth a look" group. */
    readonly findings: ReadonlyArray<ICrossCheckFinding>;
    /** An explanation for each rule issue it could help with. */
    readonly help: ReadonlyArray<IIssueHelp>;
}

/** The host's assistant, which calls a model on the host's server. */
export interface IReportAssistant {
    /** Reads the report with the issues its rules found: explains each one, and notes what the rules can't catch. Rejects when it can't. */
    crossCheck(transcript: IReportTranscript, issues: ReadonlyArray<ITranscriptIssue>): Promise<ICrossCheckResult>;
}

/** A transcript, and the field each of its keys names, which stays with the viewer. */
export interface ITranscribedReport {
    /** The id of the field each key names. */
    readonly fieldIds: ReadonlyMap<string, string>;
    /** What is sent to the assistant. */
    readonly transcript: IReportTranscript;
}

/** Defines a service for putting a report in the terms the host's assistant reads. */
export interface IAssistantService {
    /** Puts rule issues in the transcript's terms, keyed by position ("i1" is the first); one on a box the transcript leaves out is left out. */
    toTranscriptIssues(issues: ReadonlyArray<IRuleIssue>, transcribed: ITranscribedReport): Array<ITranscriptIssue>;
    /** Writes the report out as the officer reads it, box by box in form order. */
    transcribe(form: FormModel<any>): ITranscribedReport;
}

@Singleton
export class AssistantService implements IAssistantService {
    toTranscriptIssues(issues: ReadonlyArray<IRuleIssue>, transcribed: ITranscribedReport): Array<ITranscriptIssue> {
        const keys = new Map<string, string>([...transcribed.fieldIds].map(([key, fieldId]) => [fieldId, key] as const));

        return issues.flatMap((issue, index) => {
            const fieldKey = issue.field.id === undefined ? undefined : keys.get(issue.field.id);
            return fieldKey ? [{ fieldKey, key: `i${index + 1}`, message: issue.message, severity: issue.severity === RuleIssueSeverity.error ? "error" : "warning" } as const] : [];
        });
    }

    transcribe(form: FormModel<any>): ITranscribedReport {
        const pages = new Map<string, PageModel>(form.getPages().map(page => [page.id!, page] as const));
        const fields: Array<ITranscriptField> = [];
        const fieldIds = new Map<string, string>();

        for (const [fieldId, placement] of form.getFieldPlacements()) {
            const page = pages.get(placement.pageId);

            // a page's own ids aren't the officer's, and a shared section reads the same on every page
            if (!page || placement.definition.valueType === HiddenFieldModel || (placement.definition.getSectionDefinition().isShared && placement.pageOrdinal > 0)) {
                continue;
            }

            const key = `f${fields.length + 1}`;
            fields.push({ key, label: placement.definition.label, location: this.describeLocation(form, placement), value: this.getField(page, placement).describeValue() ?? "" });
            fieldIds.set(key, fieldId);
        }

        return { fieldIds, transcript: { fields, identity: { name: form.name, version: form.version } } };
    }

    /** Where a box sits, worded as the validation panel heads it: "Unit 2 · Vehicle", "Person 1 · Passengers, Row 2". */
    private describeLocation(form: FormModel<any>, placement: IFieldPlacement): string {
        const section = placement.definition.getSectionDefinition();
        const page = section.getPageDefinition();
        const pageTitle = form.getPagesFor(page).length > 1 && !section.isShared ? `${page.title} ${placement.pageOrdinal + 1}` : page.title;
        const sectionTitle = section instanceof SectionCollectionDefinition ? `${section.title}, Row ${placement.sectionOrdinal + 1}` : section.title;

        return `${pageTitle} · ${sectionTitle}`;
    }

    /** The box a placement names, in its row when its section repeats. */
    private getField(page: PageModel, placement: IFieldPlacement): FieldModel<TValueType> {
        const value = page.get<SectionModel | SectionCollection<SectionModel>>(placement.definition.getSectionDefinition());
        const section = value instanceof SectionCollection ? value.getSections<SectionModel>()[placement.sectionOrdinal] : value;

        return section.get<FieldModel<TValueType>>(placement.definition);
    }
}
