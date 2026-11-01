import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FTextField } from "@forms/core";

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
                <FBorder background="black" borderEdges={["top", "left"]} padding={{ start: 4 }} width={512}>
                    <FFormStackPanel contentAlignment="center" direction="horizontal">
                        <FLabel fontSize="6" fontWeight="bold" margin={{ end: 24 }} textColor="white">UNIT #</FLabel>
                        <FTextField
                            field={section.getUnitNumber()}
                            background="white"
                            border="hidden"
                            disabled
                            height={32}
                            inputPadding={{ start: 8, top: 0, end: 8, bottom: 0 }}
                            showLabel={false}
                            width={40}
                            onChange={(value) => binding.setValue(section.unitNumber, value)}
                        />
                    </FFormStackPanel>
                </FBorder>
                
                <FTextField field={section.getFr10Number()} width={160} borderEdges={["top", "left"]} disabled onChange={(value) => binding.setValue(section.fr10Number, value)} />
                <FTextField field={section.getCrashReportNumber()} width={290} borderEdges={["top", "left", "right"]} disabled onChange={(value) => binding.setValue(section.crashReportNumber, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
