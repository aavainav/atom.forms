import { createController, IController, Controller } from "./controller";
import { RegisterController } from "./controller-registry";
import { FormModel } from "../models/form";
import { RuleCollection } from "../validation/rule-collection";
import { RuleContext } from "../validation/rule-context";
import { IRuleIssue, RuleIssueSeverity } from "../validation/rule-issue";
import { RuleIssueCollection } from "../validation/rule-issue-collection";
import { RuleConstructor, RuleRegistry } from "../validation/rule-registry";

/** Names the rules controller. */
export const IRulesController = createController<IRulesController>("rules");

/** What one check found on a page. */
export interface IPageCheck {
    /** How many errors it found there. */
    readonly errorCount: number;
    /** How many warnings it found there. */
    readonly warningCount: number;
}

export interface IRulesController extends IController {
    /** When the rules last ran, in milliseconds since the epoch; undefined until they first do, so no issues can be told from none looked for. */
    readonly checkedAt: number | undefined;
    /** The form model that this rules controller is associated with. */
    readonly form: FormModel<any>;
    /** The collection of issues for the form. */
    readonly issueCollection: RuleIssueCollection;
    /** What the last check found on each page it covered, by page id; a page added since has none. */
    readonly pageChecks: ReadonlyMap<string, IPageCheck>;
    /** The collection of rules that help validate the form. */
    readonly ruleCollection: RuleCollection;

    /** Adds a collection of rules to this controller. */
    addRuleCollection(ruleCollection: RuleCollection): void;
    /** Gets the collection of rules. */
    getRuleCollection(): RuleCollection;
    /** Gets the rule type by name. */
    getTypeByName(name: string): RuleConstructor;
    /** Gets the issue collection. */
    getIssueCollection(): RuleIssueCollection;
    /** Validates the current form against the rule collection. */
    validate(): void;
}

/** What the rules controller holds. */
interface IRulesControllerState {
    /** When the rules last ran, or undefined until they first do. */
    readonly checkedAt?: number;
    /** The issues the last run found. */
    readonly issueCollection: RuleIssueCollection;
    /** What the last run found on each page, by page id. */
    readonly pageChecks: ReadonlyMap<string, IPageCheck>;
    /** The rules set or added through the controller, in place of the form's own; undefined to use the form's. */
    readonly ruleCollection?: RuleCollection;
}

/** Manages a form's rules and issues, reading the form through the manager each time. */
@RegisterController(IRulesController)
export class RulesController extends Controller<IRulesControllerState> implements IRulesController {
    protected readonly initialState: IRulesControllerState = { issueCollection: new RuleIssueCollection(), pageChecks: new Map<string, IPageCheck>() };

    get checkedAt(): number | undefined {
        return this.current.checkedAt;
    }

    get form(): FormModel<any> {
        return this.manager.getFormController().form;
    }

    get issueCollection(): RuleIssueCollection {
        return this.current.issueCollection;
    }

    get pageChecks(): ReadonlyMap<string, IPageCheck> {
        return this.current.pageChecks;
    }

    get ruleCollection(): RuleCollection {
        return this.current.ruleCollection ?? this.form.getRuleCollection();
    }

    set ruleCollection(ruleCollection: RuleCollection) {
        this.setState({ ruleCollection });
    }

    public addRuleCollection(ruleCollection: RuleCollection): void {
        this.setState({ ruleCollection: this.ruleCollection.addRuleCollection(ruleCollection) });
    }

    public getRuleCollection(): RuleCollection {
        return this.ruleCollection;
    }

    public getTypeByName(name: string): RuleConstructor {
        return RuleRegistry.get(name);
    }

    public getIssueCollection(): RuleIssueCollection {
        return this.issueCollection;
    }

    public reset(): void {
        // the rules the host set stay
        this.setState({ checkedAt: undefined, issueCollection: new RuleIssueCollection(), pageChecks: new Map<string, IPageCheck>() });
    }

    public validate(): void {
        // read once, so every rule is evaluated against the same form
        const form = this.form;
        let issueCollection = new RuleIssueCollection();

        for (const rule of this.ruleCollection.getRules()) {
            const pages = form.getPagesFor(rule.getPageDefinition());

            // once per page so fields compare within one page; a shared rule runs once
            for (const page of rule.isShared() ? pages.slice(0, 1) : pages) {
                const rows = rule.getSectionCollection()?.count;

                // a row rule is checked against each row on the page in turn
                const contexts = rows === undefined
                    ? [new RuleContext(form, page)]
                    : Array.from({ length: rows }, (_, index) => new RuleContext(form, page, index));

                for (const context of contexts) {
                    for (const issue of rule.validate(context)) {
                        issueCollection = issueCollection.addIssue(issue);
                    }
                }
            }
        }

        this.setState({ issueCollection, checkedAt: Date.now(), pageChecks: this.checkPages(form, issueCollection.getIssues()) });

        // setting the rules changes the controller too, so a validation is said as what happened
        const issues = issueCollection.getIssues();
        this.emitActivity({ kind: "validated", issueCount: issues.length, fields: [...new Set(issues.map(issue => issue.field.name))] });
    }

    /** Counts the issues on each page of the form, by page id; a page with none counts zero. */
    private checkPages(form: FormModel<any>, issues: ReadonlyArray<IRuleIssue>): Map<string, IPageCheck> {
        // found once each, since finding an issue's page walks the form
        const pageIds = issues.map(issue => form.getPageIdForIssue(issue));
        const count = (pageId: string, severity: RuleIssueSeverity): number =>
            issues.filter((issue, index) => pageIds[index] === pageId && issue.severity === severity).length;

        return new Map<string, IPageCheck>(form.getPages().map((page): [string, IPageCheck] => [page.id!, {
            errorCount: count(page.id!, RuleIssueSeverity.error),
            warningCount: count(page.id!, RuleIssueSeverity.warning)
        }]));
    }
}
