import React from "react";

import { useControllerManager, INavigationController, FGrid, FIcon, FListGroupItem, IRuleIssue, RuleIssueSeverity } from "@forms/core";

interface IValidationErrorEntryProps {
    /** The rule issue to display. */
    readonly issue: IRuleIssue;
}

/** Spells a field's name out as a label, for a field with none of its own: "latitude" reads "Latitude". */
function toLabel(name: string): string {
    return name.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

/** Defines one issue in the validation panel: its field and its message, on one line. Clicking it shows the field's page and focuses it, leaving the panel open to work down the list. */
export const ValidationErrorEntry = ({ issue }: IValidationErrorEntryProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const isErrorSeverity = issue.severity === RuleIssueSeverity.error;
    const label = issue.field.label || toLabel(issue.field.name);

    const handleClick = (): void => {
        const pageId = controllers.getFormController().form.getPageIdForIssue(issue);

        if (pageId && issue.field.id) {
            controllers.getController<INavigationController>(INavigationController).goTo({ pageId, fieldId: issue.field.id });
        }
    };

    return (
        <FListGroupItem onClick={handleClick}>
            <FGrid>
                <FGrid.Row>
                    <FGrid.Column auto>
                        <FIcon
                            icon={isErrorSeverity ? "exclamation-circle" : "exclamation-triangle"}
                            variant={isErrorSeverity ? "danger" : "warning"}
                        />
                    </FGrid.Column>
                    <FGrid.Column truncate>
                        <div><span className="fs-6 fw-semibold">{label}</span></div>
                        <div><small className="fw-light text-muted">{issue.message}</small></div>
                    </FGrid.Column>
                </FGrid.Row>
            </FGrid>
        </FListGroupItem>
    );
};