import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FSection } from "@forms/core";

import { DefendantSectionModel } from "../../models/complaint-page/defendant-section";
import { IOKTrafficService } from "../../services";
import { SelectBox, TextBox } from "../fields";

interface IDefendantSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<DefendantSectionModel>;
}

/** Defines the defendant section of the Oklahoma City traffic citation form's complaint page. */
export const DefendantSection = memo(function DefendantSection({ binding }: IDefendantSectionProps): React.JSX.Element {
    const section = useSection<DefendantSectionModel>(binding);
    const okTrafficService = useService<IOKTrafficService>(IOKTrafficService);

    const lastName = section.getLastName();
    const firstName = section.getFirstName();
    const middleName = section.getMiddleName();
    const address = section.getAddress();
    const city = section.getCity();
    const state = section.getState();
    const zipCode = section.getZipCode();

    const loadStateOptions = useCallback(() => okTrafficService.getStateOptions(), [okTrafficService]);

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><TextBox field={lastName} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.lastName, value)} /></div>
                <div className="w-100"><TextBox field={firstName} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.firstName, value)} /></div>
                <div className="w-100"><TextBox field={middleName} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.middleName, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><TextBox field={address} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.address, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><TextBox field={city} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.city, value)} /></div>
                <SelectBox
                    field={state}
                    load={loadStateOptions}
                    format="valueOnly"
                    width={110}
                    borderEdges={["left", "top"]}
                    onChange={(value) => binding.setValue(section.state, value)}
                />
                <TextBox field={zipCode} width={140} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.zipCode, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
