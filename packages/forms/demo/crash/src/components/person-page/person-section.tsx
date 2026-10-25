import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { dateMask, useSection, zipCodeMask, ISectionBinding, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

import { PersonSectionModel } from "../../models/person-page/person-section";
import { IDemoCrashService } from "../../services";

interface IPersonSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<PersonSectionModel>;
}

/** The driver or person the page records, and how badly they were hurt. */
export const PersonSection = memo(function PersonSection({ binding }: IPersonSectionProps): React.JSX.Element {
    const section = useSection<PersonSectionModel>(binding);
    const service = useService<IDemoCrashService>(IDemoCrashService);

    const loadInjuryOptions = useCallback(() => service.getInjuryStatusOptions(), [service]);
    const loadStateOptions = useCallback(() => service.getStateOptions(), [service]);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <div className="w-100"><FTextField height={44} field={section.getFirstName()} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.firstName, value)} /></div>
                <div className="w-100"><FTextField height={44} field={section.getLastName()} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.lastName, value)} /></div>
                <FTextField field={section.getDateOfBirth()} mask={dateMask("yyyy-MM-dd")} width={150} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.dateOfBirth, value)} />
                <FSelectField field={section.getInjuryStatus()} load={loadInjuryOptions} width={260} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.injuryStatus, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <div className="w-100"><FTextField height={44} field={section.getAddress()} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.address, value)} /></div>
                <FTextField field={section.getCity()} width={240} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.city, value)} />
                <FSelectField field={section.getState()} format="valueOnly" load={loadStateOptions} width={100} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.state, value)} />
                <FTextField field={section.getZipCode()} mask={zipCodeMask} width={140} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.zipCode, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
