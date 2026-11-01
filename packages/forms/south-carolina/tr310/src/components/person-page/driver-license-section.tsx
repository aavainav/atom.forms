import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FSelectField, FTextField } from "@forms/core";

import { DriverLicenseSectionModel } from "../../models/person-page/driver-license-section";
import { ITR310Service } from "../../services";

interface IDriverLicenseSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<DriverLicenseSectionModel>;
}

/** Defines the driver licence section of the TR-310, which applies when the page records a driver rather than a non-motorist. */
export const DriverLicenseSection = memo(function DriverLicenseSection({ binding }: IDriverLicenseSectionProps): React.JSX.Element {
    const section = useSection<DriverLicenseSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const state = section.getState();

    const loadStateOptions = useCallback(() => tr310Service.getStateOptions(), [tr310Service]);
    const loadJurisdictionOptions = useCallback(() => tr310Service.getLicenseJurisdictionOptions(), [tr310Service]);

    return (
        <FSection>
            <FBorder background="black" borderEdges={["top", "left", "right"]}>
                <FLabel fontSize="6" fontWeight="bold" textAlignment="center" textColor="white">DRIVER</FLabel>
            </FBorder>
            <FFormStackPanel direction="horizontal">
                <FFormStackPanel height={44} direction="horizontal">
                    <FTextField field={section.getNumber()} width={260} maxlength={25} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.number, value)} />
                    <FSelectField field={state} format="valueOnly" load={loadStateOptions} width={80} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.state, value)} />
                    <FTextField field={section.getClass()} width={90} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.class, value)} />
                </FFormStackPanel>
                <FBorder borderEdges={["top", "left", "right"]} height={44} width={542}>
                    {/* <FLabel textAlignment="center">DL Jurisdiction</FLabel> */}
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getJurisdiction()}
                            format="valueOnly"
                            load={loadJurisdictionOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.jurisdiction, value)}
                        />
                        <FFormStackPanel direction="horizontal">
                            <FFormStackPanel direction="vertical">
                                <FLabel><span className="fw-bold">0</span> NOT LICENSED</FLabel>
                            </FFormStackPanel>
                            <FFormStackPanel direction="vertical">
                                <FLabel><span className="fw-bold">1</span> US STATE</FLabel>
                                <FLabel><span className="fw-bold">2</span> CANADA</FLabel>
                                <FLabel><span className="fw-bold">3</span> MEXICO</FLabel>
                            </FFormStackPanel>
                            <FFormStackPanel direction="vertical">
                                <FLabel><span className="fw-bold">4</span> OTHER INT'L LICENSE</FLabel>
                                <FLabel><span className="fw-bold">5</span> US GOVERNMENT</FLabel>
                                <FLabel><span className="fw-bold">6</span> INDIAN NATION</FLabel>
                            </FFormStackPanel>
                            <FFormStackPanel direction="vertical">
                                <FLabel><span className="fw-bold">7</span> NOT APPLICABLE</FLabel>
                                <FLabel><span className="fw-bold">9</span> UNKNOWN</FLabel>
                            </FFormStackPanel>
                        </FFormStackPanel>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
        </FSection>
    );
});
