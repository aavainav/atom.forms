import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FNumberField, FSection, FTextField } from "@forms/core";

import { PaymentSectionModel } from "../../models/citation-page/payment-section";

interface IPaymentSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<PaymentSectionModel>;
}

/** The payment section of the citation page. The two amounts are number fields; the converter below puts them on the page as the currency the form prints while the model keeps holding a number. */
export const PaymentSection = memo(function PaymentSection({ binding }: IPaymentSectionProps): React.JSX.Element {
    const section = useSection<PaymentSectionModel>(binding);
    const dueDate = section.getDueDate();
    const amountDue = section.getAmountDue();
    const increasedDueDate = section.getIncreasedDueDate();
    const increasedAmountDue = section.getIncreasedAmountDue();

    return (
        <FSection binding={binding}>
            <div className="small mt-2">If paid on or before the court date, no appearance is required:</div>
            <FFormStackPanel direction="horizontal">
                <FTextField field={dueDate} type="date" width={160} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.dueDate, value)} />
                <FNumberField field={amountDue} width={160} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.amountDue, value)} />
            </FFormStackPanel>
            <div className="small mt-2">If the increased amount is paid in full after the court date, no appearance is required:</div>
            <FFormStackPanel direction="horizontal">
                <FTextField field={increasedDueDate} type="date" width={160} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.increasedDueDate, value)} />
                <FNumberField field={increasedAmountDue} width={220} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.increasedAmountDue, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
