import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FNumberField, FSection, FTextField } from "@forms/core";

import { OffenseSectionModel } from "../../models/complaint-page/offense-section";

interface IOffenseSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<OffenseSectionModel>;
}

/** Defines the offense notes and amount due of the Oklahoma City traffic citation form's complaint page. */
export const OffenseSection = memo(function OffenseSection({ binding }: IOffenseSectionProps): React.JSX.Element {
    const section = useSection<OffenseSectionModel>(binding);
    const notes = section.getNotes();
    const dueDate = section.getDueDate();
    const amountDue = section.getAmountDue();

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={notes} height={70} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.notes, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <FTextField field={dueDate} type="date" width={250} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.dueDate, value)} />
                <FNumberField field={amountDue} width={170} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.amountDue, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
