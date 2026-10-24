import { createController, IController, Controller } from "./controller";
import { RegisterController } from "./controller-registry";
import { FormModel } from "../models/form";
import { RuleCollection } from "../validation/rule-collection";
import { RuleContext } from "../validation/rule-context";
import { RuleIssueCollection } from "../validation/rule-issue-collection";
import { RuleConstructor, RuleRegistry } from "../validation/rule-registry";

export interface IRulesController extends IController {
    /** When the rules last ran, in milliseconds since the epoch; undefined until they first do, so no issues can be told from none looked for. */
    readonly checkedAt: number | undefined;
    /** The form model that this rules controller is associated with. */
    readonly form: FormModel<any>;
    /** The collection of issues for the form. */
    readonly issueCollection: RuleIssueCollection;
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

/** Names the rules controller. */
export const IRulesController = createController<IRulesController>("rules");

/** Manages a form's rules and issues, reading the form through the manager each time. */
@RegisterController(IRulesController)
export class RulesController extends Controller implements IRulesController {
    protected readonly initialState = {};

    public checkedAt: number | undefined = undefined;
    public issueCollection: RuleIssueCollection = new RuleIssueCollection();

    private _ruleCollection?: RuleCollection;

    get form(): FormModel<any> {
        return this.manager.getFormController().form;
    }

    get ruleCollection(): RuleCollection {
        return this._ruleCollection ?? this.form.getRuleCollection();
    }

    set ruleCollection(ruleCollection: RuleCollection) {
        this._ruleCollection = ruleCollection;
    }

    public addRuleCollection(ruleCollection: RuleCollection): void {
        this._ruleCollection = this.ruleCollection.addRuleCollection(ruleCollection);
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

        this.issueCollection = issueCollection;
        this.checkedAt = Date.now();
        this.emitChanged();
    }

    public dispose(): void {
        this.issueCollection = new RuleIssueCollection();
        this.checkedAt = undefined;
    }
}
