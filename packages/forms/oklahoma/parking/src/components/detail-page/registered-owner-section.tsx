import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

import { RegisteredOwnerSectionModel } from "../../models/detail-page/registered-owner-section";
import { IOKParkingService } from "../../services";

interface IRegisteredOwnerSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<RegisteredOwnerSectionModel>;
}

/** Defines the registered owner section of the Oklahoma City parking violation form's detail page. */
export const RegisteredOwnerSection = memo(function RegisteredOwnerSection({ binding }: IRegisteredOwnerSectionProps): React.JSX.Element {
    const section = useSection<RegisteredOwnerSectionModel>(binding);
    const okParkingService = useService<IOKParkingService>(IOKParkingService);

    const firstName = section.getFirstName();
    const middleName = section.getMiddleName();
    const lastName = section.getLastName();
    const suffix = section.getSuffix();
    const address = section.getAddress();
    const city = section.getCity();
    const state = section.getState();
    const zipCode = section.getZipCode();

    const loadStateOptions = useCallback(() => okParkingService.getStateOptions(), [okParkingService]);

    return (
        <FSection binding={binding}>
            <div className="fw-bold mt-3">REGISTERED OWNER</div>
            <FFormStackPanel direction="horizontal">
                <div className="w-100">
                    <FTextField field={firstName} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.firstName, value)} />
                </div>
                <div className="w-100">
                    <FTextField field={middleName} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.middleName, value)} />
                </div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100">
                    <FTextField field={lastName} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.lastName, value)} />
                </div>
                <FTextField field={suffix} width={110} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.suffix, value)} />
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100">
                    <FTextField field={address} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.address, value)} />
                </div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100">
                    <FTextField field={city} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.city, value)} />
                </div>
                <FSelectField field={state} load={loadStateOptions} format="valueOnly" width={110} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.state, value)} />
                <FTextField field={zipCode} width={140} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.zipCode, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
