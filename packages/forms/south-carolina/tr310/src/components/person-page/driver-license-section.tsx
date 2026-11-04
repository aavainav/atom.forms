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
                    <FSelectField field={state} borderEdges={["top", "left"]} format="valueOnly" load={loadStateOptions} width={80} onChange={(value) => binding.setValue(section.state, value)} />
                    <FTextField field={section.getClass()} width={90} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.class, value)} />
                </FFormStackPanel>
                <FBorder borderEdges={["top", "left", "right"]} height={44} width={542}>
                    {/* <FLabel textAlignment="center">DL Jurisdiction</FLabel> */}
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getJurisdiction()}
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            load={loadJurisdictionOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.jurisdiction, value)}
                        />
                        <FFormStackPanel direction="horizontal">
                            <FFormStackPanel direction="vertical">
                                <FLabel><span className="fw-bold">0</span> Not Licensed</FLabel>
                            </FFormStackPanel>
                            <FFormStackPanel direction="vertical">
                                <FLabel><span className="fw-bold">1</span> US State</FLabel>
                                <FLabel><span className="fw-bold">2</span> Canada</FLabel>
                                <FLabel><span className="fw-bold">3</span> Mexico</FLabel>
                            </FFormStackPanel>
                            <FFormStackPanel direction="vertical">
                                <FLabel><span className="fw-bold">4</span> Other Int'l License</FLabel>
                                <FLabel><span className="fw-bold">5</span> US Government</FLabel>
                                <FLabel><span className="fw-bold">6</span> Indian Nation</FLabel>
                            </FFormStackPanel>
                            <FFormStackPanel direction="vertical">
                                <FLabel><span className="fw-bold">7</span> Not Applicable</FLabel>
                                <FLabel><span className="fw-bold">9</span> Unknown</FLabel>
                            </FFormStackPanel>
                        </FFormStackPanel>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
        </FSection>
    );
});
