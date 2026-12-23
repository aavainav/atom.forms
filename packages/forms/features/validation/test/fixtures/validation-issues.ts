import { fake } from "@common/testing";
import { IRuleIssue, ControllerManager, FormModel, Rule, RuleCollection, RuleIssueSeverity, SectionDefinition } from "@forms/core";

/** A page of the fake form: its definition's title, and the ids of its instances in order. */
export interface IFakePage {
    readonly title: string;
    readonly ids: ReadonlyArray<string>;
}

/** What an issue needs to say where it is, and what it says. */
export interface IFakeIssue {
    readonly field: { readonly id?: string; readonly label: string; readonly name: string };
    readonly message: string;
    readonly page: IFakePage;
    /** The id of the page instance the issue was raised on. */
    readonly pageId: string;
    readonly section: string;
    readonly severity?: RuleIssueSeverity;
    /** Whether the section holds the same values on every copy of a repeating page. */
    readonly shared?: boolean;
}

const issuePages = new WeakMap<IRuleIssue, string>();

/** Builds an issue the panel can place: its section, made on the real definition's prototype, answers with its page. */
export function issue({ field, message, page, pageId, section, severity = RuleIssueSeverity.error, shared = false }: IFakeIssue): IRuleIssue {
    const built: IRuleIssue = {
        field: { ...field, value: "" },
        message,
        section: Object.assign(Object.create(SectionDefinition.prototype), { isShared: shared, title: section, getPageDefinition: () => page }),
        severity
    };

    issuePages.set(built, pageId);

    return built;
}

/** An issue saying only what is wrong and how badly, for a test that never places it. */
export function issueSaying(message: string, severity: RuleIssueSeverity = RuleIssueSeverity.error): IRuleIssue {
    return { field: { label: "First Name", name: "firstName", value: "" }, message, section: fake<SectionDefinition>(SectionDefinition), severity };
}

/** A controller manager over a fake form, made on the real form's prototype, that knows only the pages given and which page each issue was raised on. */
export function controllersFor(pages: ReadonlyArray<IFakePage>): ControllerManager {
    const controllers = new ControllerManager();
    const form: FormModel<any> = Object.assign(Object.create(FormModel.prototype), {
        history: [],
        id: "form-1",
        mode: "editable",
        name: "Fake",
        status: "draft",
        version: "1.0",
        getPageIdForIssue: (raised: IRuleIssue) => issuePages.get(raised),
        getPages: () => pages.flatMap(page => page.ids.map(id => ({ id }))),
        getPagesFor: (definition: IFakePage) => (pages.find(page => page === definition)?.ids ?? []).map(id => ({ id }))
    });

    controllers.loadForm(form);

    return controllers;
}

/** Rules that find the issues given, as the report's own would; none for a clean check. */
export function rulesFinding(issues: ReadonlyArray<IRuleIssue>): RuleCollection {
    const rule = fake<Rule>(Rule, {
        // read on the page the first issue is on, once however many copies it has
        getPageDefinition: () => issues[0].section.getPageDefinition(),
        getSectionCollection: () => undefined,
        isShared: () => true,
        validate: () => [...issues]
    });

    return new RuleCollection(issues.length === 0 ? [] : [rule]);
}
