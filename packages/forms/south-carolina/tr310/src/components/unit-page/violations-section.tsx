import React, { memo } from "react";
import { useSection, FieldDefinition, ISectionBinding, StringFieldModel, FFormStackPanel, FLabel, FSection, FTextField } from "@forms/core";

import { ViolationsSectionModel } from "../../models/unit-page/violations-section";

interface IViolationsSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<ViolationsSectionModel>;
}

/** One of the two violation rows the form prints. */
interface IViolationRow {
    readonly charge: FieldDefinition<StringFieldModel>;
    readonly statuteNumber: FieldDefinition<StringFieldModel>;
    readonly ticketNumber: FieldDefinition<StringFieldModel>;
}

/** Defines the violations section of the TR-310 unit page; the form prints a fixed two rows. */
export const ViolationsSection = memo(function ViolationsSection({ binding }: IViolationsSectionProps): React.JSX.Element {
    const section = useSection<ViolationsSectionModel>(binding);

    const rows: ReadonlyArray<IViolationRow> = [
        { statuteNumber: section.oneStatuteNumber, charge: section.oneCharge, ticketNumber: section.oneTicketNumber },
        { statuteNumber: section.twoStatuteNumber, charge: section.twoCharge, ticketNumber: section.twoTicketNumber }
    ];

    return (
        <FSection>
            <FLabel fontSize="6" textAlignment="center"><span className="fw-bold">VIOLATIONS</span></FLabel>
            {rows.map((row, index) => (
                <FFormStackPanel key={index} height={44} direction="horizontal">
                    <FTextField field={section.get<StringFieldModel>(row.statuteNumber)} width={220} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(row.statuteNumber, value)} />
                    <FTextField field={section.get<StringFieldModel>(row.charge)} width={552} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(row.charge, value)} />
                    <FTextField field={section.get<StringFieldModel>(row.ticketNumber)} width={200} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(row.ticketNumber, value)} />
                </FFormStackPanel>
            ))}
        </FSection>
    );
});
