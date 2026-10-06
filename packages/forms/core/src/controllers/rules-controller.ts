import { Controller, ControllerKey, IController } from "./controller";
import { RegisterController } from "./controller-registry";
import { FormModel } from "../models/form";
import { RuleCollection } from "../models/validation/rule-collection";
import { RuleContext } from "../models/validation/rule-context";
import { RuleIssueCollection } from "../models/validation/rule-issue-collection";
import { RuleConstructor, RuleRegistry } from "../models/validation/rule-registry";

export interface IRulesController extends IController {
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

/** Manages a form's rules and issues, reading the form through the manager each time. */
@RegisterController(ControllerKey.rules)
export class RulesController extends Controller implements IRulesController {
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
                for (const issue of rule.validate(new RuleContext(form, page))) {
                    issueCollection = issueCollection.addIssue(issue);
                }
            }
        }

        this.issueCollection = issueCollection;
        this.emitChanged();
    }

    public dispose(): void {
        this.issueCollection = new RuleIssueCollection();
    }
}
