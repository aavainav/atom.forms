import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FLabel, FSection, FSelectField, FTextField } from "@forms/core";

import { OwnerSectionModel } from "../../models/unit-page/owner-section";
import { ITR310Service } from "../../services";

interface IOwnerSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<OwnerSectionModel>;
}

/** Defines the registered owner section of the TR-310 unit page. */
export const OwnerSection = memo(function OwnerSection({ binding }: IOwnerSectionProps): React.JSX.Element {
    const section = useSection<OwnerSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const state = section.getState();
    const loadStateOptions = useCallback(() => tr310Service.getStateOptions(), [tr310Service]);

    return (
        <FSection>
            <FLabel fontSize="6"><span className="fw-bold">NAME OF OWNER</span></FLabel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getFirstName()} width={170} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.firstName, value)} />
                <FTextField field={section.getMiddleName()} width={54} maxlength={1} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.middleName, value)} />
                <FTextField field={section.getLastName()} width={170} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.lastName, value)} />
                <FTextField field={section.getAddress()} width={250} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.address, value)} />
                <FTextField field={section.getCity()} width={150} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.city, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FSelectField field={state} borderEdges={["top", "left"]} format="valueOnly" load={loadStateOptions} width={80} onChange={(value) => binding.setValue(section.state, value)} />
                <FTextField field={section.getZipCode()} width={100} maxlength={10} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.zipCode, value)} />
                <FTextField field={section.getDriverLicenseNumber()} width={260} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.driverLicenseNumber, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
