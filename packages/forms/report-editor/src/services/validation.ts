import { createService, Singleton } from "@shrub/core";
import { IControllerManager, ILayoutController, IPanelController, RuleIssueCollection } from "@forms/core";

export const IValidationService = createService<IValidationService>("report-editor-validation-service");

/** Defines a service for validating a report and showing what it found. */
export interface IValidationService {
    /** Validates the form the controllers hold and marks the failing fields on the form, showing nothing, then returns what was found. */
    check(controllers: IControllerManager): RuleIssueCollection;
    /** Validates the form the controllers hold, marks the failing fields on the form and shows what was found where the layout shows it -- the panel on paper, under each box and on the review in the wizard -- then returns what was found. */
    validate(controllers: IControllerManager): RuleIssueCollection;
}

@Singleton
export class ValidationService implements IValidationService {
    check(controllers: IControllerManager): RuleIssueCollection {
        // the rules controller is cached by the manager and reads the current form, so its issues survive edits
        const rulesController = controllers.getRulesController();
        rulesController.validate();

        const issueCollection = rulesController.getIssueCollection();
        controllers.getFormController().update({ update: form => form.validate(issueCollection) });

        return issueCollection;
    }

    validate(controllers: IControllerManager): RuleIssueCollection {
        const issueCollection = this.check(controllers);

        // the wizard says it under each box and on its review, so the panel is left for whoever opens it; a clean check opens nothing
        if (controllers.getController<ILayoutController>(ILayoutController).layout !== "wizard" && issueCollection.getIssues().length > 0) {
            controllers.getController<IPanelController>(IPanelController).show("validation");
        }

        return issueCollection;
    }
}
