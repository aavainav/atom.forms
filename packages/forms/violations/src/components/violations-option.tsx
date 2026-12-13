import React from "react";
import { useService } from "@common/react";
import { IFormCatalogItem } from "@forms/catalog";
import { useControllerState, IFormController, FButton, FIcon, FTooltip, TooltipPlacement } from "@forms/core";

import { isViolationsClosed } from "../models";
import { IViolationSelectorService, IViolationService } from "../services";

/** Defines the props the violations option is rendered with. Declared here rather than imported so that nothing in this package depends on whoever renders it. */
export interface IViolationsOptionProps {
    /** The catalog item the form was loaded from, which the binding is resolved by. */
    readonly catalogItem: IFormCatalogItem;
    /** The name the option is offered under, shown as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as whoever renders it lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
}

/** Defines the option for choosing the violations the citation is written for. It is disabled once the form has closed its violations. */
export const ViolationsOption = ({ catalogItem, title, tooltipPlacement }: IViolationsOptionProps): React.JSX.Element => {
    const violationSelectorService = useService<IViolationSelectorService>(IViolationSelectorService);
    const violationService = useService<IViolationService>(IViolationService);

    const binding = violationService.getBinding(catalogItem);

    // only whether it is closed, so the button follows the form closing (on being issued, say) and not every edit
    const isClosed = useControllerState<IFormController, boolean>(IFormController, formController => !!binding && isViolationsClosed(formController.form, binding));

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="violations-button" variant="light" type="button" disabled={isClosed} onClick={() => violationSelectorService.openSelector()}>
                <FIcon icon="card-checklist" />
            </FButton>
        </FTooltip>
    );
};
