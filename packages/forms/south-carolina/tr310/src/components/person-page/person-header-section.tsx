import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FSelectField, FTextField } from "@forms/core";

import { PersonHeaderSectionModel } from "../../models/person-page/person-header-section";
import { ITR310Service } from "../../services";

interface IPersonHeaderSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<PersonHeaderSectionModel>;
}

/** Defines the person page's header, identifying which person of which unit the page records. */
export const PersonHeaderSection = memo(function PersonHeaderSection({ binding }: IPersonHeaderSectionProps): React.JSX.Element {
    const section = useSection<PersonHeaderSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadPersonTypeOptions = useCallback(() => tr310Service.getPersonTypeOptions(), [tr310Service]);

    return (
        <FSection>
            <FFormStackPanel direction="horizontal">
                <FFormStackPanel height={44} direction="horizontal">
                    <FBorder background="black" borderEdges={["top", "left"]} width={452}>
                        <FFormStackPanel direction="horizontal">
                            <FLabel fontSize="6" fontWeight="bold" textColor="white">PERSON #</FLabel>
                            <FTextField field={section.getPersonNumber()} width={90} border="hidden" disabled onChange={(value) => binding.setValue(section.personNumber, value)} />
                        </FFormStackPanel>
                    </FBorder>
                    <FTextField field={section.getUnitNumber()} width={60} borderEdges={["top", "left"]} disabled onChange={(value) => binding.setValue(section.unitNumber, value)} />

                    <FBorder borderEdges={["top", "left"]} height={44} width={200}>
                        <FFormStackPanel direction="horizontal">
                            <FSelectField
                                field={section.getPersonType()}
                                format="valueOnly"
                                load={loadPersonTypeOptions}
                                showLabel={false}
                                height={40}
                                width={40}
                                onChange={(value) => binding.setValue(section.personType, value)}
                            />
                            <FFormStackPanel direction="vertical">
                                <FLabel><span className="fw-bold">1</span> MV DRIVER</FLabel>
                                <FLabel><span className="fw-bold">3</span> NON-MOTORIST</FLabel>
                            </FFormStackPanel>
                        </FFormStackPanel>
                    </FBorder>

                    <FTextField field={section.getCrashReportNumber()} width={260} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.crashReportNumber, value)} />
                </FFormStackPanel>
            </FFormStackPanel>
        </FSection>
    );
});
