import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { UnitHeaderSectionModel } from "../../models/unit-page/unit-header-section";

interface IUnitHeaderSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<UnitHeaderSectionModel>;
}

/** Defines the unit page's header, identifying which unit the page records. */
export const UnitHeaderSection = memo(function UnitHeaderSection({ binding }: IUnitHeaderSectionProps): React.JSX.Element {
    const section = useSection<UnitHeaderSectionModel>(binding);

    return (
        <FSection>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getUnitNumber()} width={90} borderEdges={["top", "left"]} disabled onChange={(value) => binding.setValue(section.unitNumber, value)} />
                <FTextField field={section.getFr10Number()} width={160} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.fr10Number, value)} />
                <FTextField field={section.getCrashReportNumber()} width={240} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.crashReportNumber, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
