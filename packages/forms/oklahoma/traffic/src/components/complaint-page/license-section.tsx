import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FSection } from "@forms/core";

import { LicenseSectionModel } from "../../models/complaint-page/license-section";
import { IOKTrafficService } from "../../services";
import { SelectBox, TextBox } from "../fields";

interface ILicenseSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<LicenseSectionModel>;
}

/** Defines the driver license section of the Oklahoma City traffic citation form's complaint page. */
export const LicenseSection = memo(function LicenseSection({ binding }: ILicenseSectionProps): React.JSX.Element {
    const section = useSection<LicenseSectionModel>(binding);
    const okTrafficService = useService<IOKTrafficService>(IOKTrafficService);

    const identifier = section.getIdentifier();
    const licenseClass = section.getLicenseClass();
    const endorsements = section.getEndorsements();
    const state = section.getState();
    const expires = section.getExpires();

    const loadStateOptions = useCallback(() => okTrafficService.getStateOptions(), [okTrafficService]);

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><TextBox field={identifier} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.identifier, value)} /></div>
                <TextBox field={licenseClass} width={110} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.licenseClass, value)} />
                <TextBox field={endorsements} width={140} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.endorsements, value)} />
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <SelectBox
                    field={state}
                    load={loadStateOptions}
                    format="valueOnly"
                    width={110}
                    borderEdges={["left", "top"]}
                    onChange={(value) => binding.setValue(section.state, value)}
                />
                <TextBox field={expires} type="date" width={170} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.expires, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
