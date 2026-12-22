import { fake } from "@common/testing";
import { IWorkflow, IWorkflowEntry, FormMapper, FormMode, FormModel, FormStatus, PageDefinition, PageModel, Rule, RuleCollection, RuleIssueSeverity, SectionDefinition } from "@forms/core";

export interface IFakeFormOptions {
    readonly hasMapper?: boolean;
    readonly history?: ReadonlyArray<IWorkflowEntry>;
    readonly id?: string;
    readonly isDirty?: boolean;
    readonly mode?: FormMode;
    readonly name?: string;
    readonly reportNumber?: string;
    readonly revision?: number;
    readonly status?: FormStatus;
    readonly version?: string;
    readonly workflow?: IWorkflow;
}

/** Stands in for a form: the audit reads only its identity, its status, its history, its mode and what its mapper extracts. */
export function fakeForm(data: object = {}, options: IFakeFormOptions = {}): FormModel<any> {
    const { hasMapper = true, history = [], id = "form-1", isDirty = false, mode = "editable", name = "Fake Form", reportNumber, revision = 0, status = "draft", version = "1.0", workflow } = options;
    // the one page, which every issue is on
    const page = fake<PageModel>(PageModel, { id: "page-1" });

    return fake(FormModel<any>, {
        history,
        id,
        mode,
        name,
        revision,
        status,
        version,
        workflow,
        mapper: hasMapper ? fake(FormMapper<FormModel<any>, object>, { extract: () => data }) : undefined,
        getIsDirty: () => isDirty,
        getReportNumber: () => reportNumber,
        getRuleCollection: () => new RuleCollection([]),
        getPageIdForIssue: () => page.id,
        getPages: () => [page],
        getPagesFor: () => [page],
        // a fake holds no behaviors, so running them leaves it as it is
        applyBehaviors(this: FormModel<any>) {
            return this;
        },
        // a fake holds no hints, so hinting leaves it as it is
        hintFields(this: FormModel<any>) {
            return this;
        }
    });
}

/** A rule that reports an issue against each of the named fields. */
export function failingRule(...fieldNames: Array<string>): Rule {
    return fake(Rule, {
        getPageDefinition: () => fake(PageDefinition),
        isShared: () => true,
        validate: () => fieldNames.map(name => ({ field: { name, label: name, value: "" }, section: fake(SectionDefinition), message: "Invalid.", severity: RuleIssueSeverity.error }))
    });
}
