import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

import { WitnessSectionModel } from "../../models/supplement-page/witness-section";
import { IOKTrafficService } from "../../services";

interface IWitnessSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<WitnessSectionModel>;
}

/** Defines the witness/complainant section of the Oklahoma City traffic citation form's supplement page. */
export const WitnessSection = memo(function WitnessSection({ binding }: IWitnessSectionProps): React.JSX.Element {
    const section = useSection<WitnessSectionModel>(binding);
    const okTrafficService = useService<IOKTrafficService>(IOKTrafficService);

    const type = section.getType();
    const witnessName = section.getWitnessName();
    const address = section.getAddress();
    const city = section.getCity();
    const state = section.getState();
    const zipCode = section.getZipCode();
    const phone = section.getPhone();
    const socialSecurityNumber = section.getSocialSecurityNumber();
    const email = section.getEmail();

    const loadStateOptions = useCallback(() => okTrafficService.getStateOptions(), [okTrafficService]);

    return (
        <FSection binding={binding}>
            <div className="fw-bold mt-3">Witness/Complainant Info</div>
            <FFormStackPanel direction="horizontal">
                <FTextField field={type} width={170} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.type, value)} />
                <div className="w-100"><FTextField field={witnessName} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.witnessName, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={address} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.address, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={city} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.city, value)} /></div>
                <FSelectField
                    field={state}
                    load={loadStateOptions}
                    format="valueOnly"
                    width={110}
                    borderEdges={["left", "top"]}
                    onChange={(value) => binding.setValue(section.state, value)}
                />
                <FTextField field={zipCode} width={140} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.zipCode, value)} />
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <FTextField field={phone} width={190} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.phone, value)} />
                <FTextField field={socialSecurityNumber} width={170} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.socialSecurityNumber, value)} />
                <div className="w-100"><FTextField field={email} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.email, value)} /></div>
            </FFormStackPanel>
        </FSection>
    );
});
