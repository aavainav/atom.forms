import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, IOptionValue, ISectionBinding, FBorder, FFieldControl, FFieldSelect, FFormStackPanel, FGrid, FLabel, FSection, FSelectField, FTextField } from "@forms/core";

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
            <FLabel fontSize="6"><span className="fw-bold">DRIVER</span></FLabel>
            <FFormStackPanel direction="horizontal">
                <FFormStackPanel height={44} direction="horizontal">
                    <FTextField field={section.getNumber()} width={260} maxlength={25} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.number, value)} />
                    <FFieldControl width={80} label={state.label} labelFor={state.id} borderEdges={["top", "left"]}>
                        <FFieldSelect
                            id={state.id}
                            disabled={!state.getIsEnabled()}
                            format="valueOnly"
                            issueSeverity={state.getIssueSeverity()}
                            options={loadStateOptions}
                            searchable
                            value={state.getValue()}
                            onChange={(value) => binding.setValue(section.state, value as IOptionValue)}
                        />
                    </FFieldControl>
                    <FTextField field={section.getClass()} width={90} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.class, value)} />
                </FFormStackPanel>
                <FBorder borderEdges={["top", "left", "right"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">DL Jurisdiction</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getJurisdiction()}
                            format="valueOnly"
                            load={loadJurisdictionOptions}
                            showLabel={false}
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.jurisdiction, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">0</span> NOT LICENSED</FLabel>
                                    <FLabel><span className="fw-bold">1</span> US STATE</FLabel>
                                    <FLabel><span className="fw-bold">2</span> CANADA</FLabel>
                                    <FLabel><span className="fw-bold">3</span> MEXICO</FLabel>
                                    <FLabel><span className="fw-bold">4</span> OTHER INT'L LICENSE</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">5</span> US GOVERNMENT</FLabel>
                                    <FLabel><span className="fw-bold">6</span> INDIAN NATION</FLabel>
                                    <FLabel><span className="fw-bold">7</span> NOT APPLICABLE</FLabel>
                                    <FLabel><span className="fw-bold">9</span> UNKNOWN</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
        </FSection>
    );
});
