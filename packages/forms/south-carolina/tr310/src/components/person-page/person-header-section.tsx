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
                    <FBorder background="black" borderEdges={["top", "left"]} padding={{ start: 4 }} width={452}>
                        <FFormStackPanel contentAlignment="center" direction="horizontal">
                            <FLabel fontSize="6" fontWeight="bold" margin={{ end: 24 }} textColor="white">PERSON #</FLabel>
                            <FTextField
                                field={section.getPersonNumber()}
                                background="white"
                                border="hidden"
                                disabled
                                height={32}
                                inputPadding={{ start: 8, top: 0, end: 8, bottom: 0 }}
                                showLabel={false}
                                width={40}
                                onChange={(value) => binding.setValue(section.personNumber, value)}
                            />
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
                                <FLabel><span className="fw-bold">1</span> MV Driver</FLabel>
                                <FLabel><span className="fw-bold">3</span> Non-Motorist</FLabel>
                            </FFormStackPanel>
                        </FFormStackPanel>
                    </FBorder>

                    <FTextField field={section.getCrashReportNumber()} width={260} borderEdges={["top", "left", "right"]} disabled onChange={(value) => binding.setValue(section.crashReportNumber, value)} />
                </FFormStackPanel>
            </FFormStackPanel>
        </FSection>
    );
});
