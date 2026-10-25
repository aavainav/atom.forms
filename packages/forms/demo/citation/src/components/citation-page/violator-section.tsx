import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { dateMask, useSection, zipCodeMask, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FSelectField, FShowIn, FTextField } from "@forms/core";

import { ViolatorSectionModel } from "../../models/citation-page/violator-section";
import { IDemoCitationService } from "../../services";

interface IViolatorSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<ViolatorSectionModel>;
}

/** The person cited, shared by every citation page. */
export const ViolatorSection = memo(function ViolatorSection({ binding }: IViolatorSectionProps): React.JSX.Element {
    const section = useSection<ViolatorSectionModel>(binding);
    const service = useService<IDemoCitationService>(IDemoCitationService);

    const loadSexOptions = useCallback(() => service.getSexOptions(), [service]);
    const loadStateOptions = useCallback(() => service.getStateOptions(), [service]);

    return (
        <FSection binding={binding}>
            {/* the section's title on a black band, as the paper form draws it */}
            <FShowIn layout="paper">
                <FBorder background="black" borderEdges={["top", "left", "right"]}>
                    <FLabel fontSize="6" padding={{ bottom: 2, top: 2 }} textAlignment="center" textColor="white"><span className="fw-bold">VIOLATOR</span></FLabel>
                </FBorder>
            </FShowIn>
            <FFormStackPanel height={44} direction="horizontal">
                <div className="w-100"><FTextField height={44} field={section.getFirstName()} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.firstName, value)} /></div>
                <FTextField field={section.getLastName()} width={170} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.lastName, value)} />
                <FTextField field={section.getDateOfBirth()} mask={dateMask("yyyy-MM-dd")} width={130} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.dateOfBirth, value)} />
                <FSelectField field={section.getSex()} load={loadSexOptions} width={100} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.sex, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <div className="w-100"><FTextField height={44} field={section.getAddress()} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.address, value)} /></div>
                <FTextField field={section.getCity()} width={140} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.city, value)} />
                <FSelectField field={section.getState()} format="valueOnly" load={loadStateOptions} width={80} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.state, value)} />
                <FTextField field={section.getZipCode()} mask={zipCodeMask} width={100} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.zipCode, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
