import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, zipCodeMask, ISectionBinding, FBorder, FCheckboxField, FFormStackPanel, FLabel, FNumberField, FSection, FSelectField, FTextField } from "@forms/core";

import { TrialViolatorSectionModel } from "../../models/trial-page/violator-section";
import { s438DateMask } from "../../models/s438-formats";
import { IS438CitationService } from "../../services";

interface ITrialViolatorSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<TrialViolatorSectionModel>;
}

/** Defines the violator section for the trial page of the S438 citation form. */
export default memo(function TrialViolatorSection({ binding }: ITrialViolatorSectionProps): React.JSX.Element {
    const section = useSection<TrialViolatorSectionModel>(binding);
    const s438CitationService = useService<IS438CitationService>(IS438CitationService);

    const loadStateOptions = useCallback(() => s438CitationService.getStateOptions(), [s438CitationService]);
    const loadGenderOptions = useCallback(() => s438CitationService.getGenderOptions(), [s438CitationService]);
    const loadLicenseClassOptions = useCallback(() => s438CitationService.getLicenseClassOptions(), [s438CitationService]);
    const loadRaceOptions = useCallback(() => s438CitationService.getRaceOptions(), [s438CitationService]);
    const loadHairColorOptions = useCallback(() => s438CitationService.getHairColorOptions(), [s438CitationService]);
    const loadEyeColorOptions = useCallback(() => s438CitationService.getEyeColorOptions(), [s438CitationService]);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getFirstName()} width={196} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.firstName, value)} />
                <FTextField field={section.getMiddleName()} width={196} borderEdges={["top"]} onChange={(value) => binding.setValue(section.middleName, value)} />
                <FTextField field={section.getLastName()} width={196} borderEdges={["top", "right"]} onChange={(value) => binding.setValue(section.lastName, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getStreetAddress()} width={588} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.streetAddress, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getCity()} width={294} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.city, value)} />
                <FSelectField field={section.getState()} load={loadStateOptions} format="valueOnly" width={147} borderEdges={["top"]} onChange={(value) => binding.setValue(section.state, value)} />
                <FTextField field={section.getZipCode()} mask={zipCodeMask} width={147} borderEdges={["top", "right"]} onChange={(value) => binding.setValue(section.zipCode, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FSelectField field={section.getDriverLicenseState()} load={loadStateOptions} format="valueOnly" width={88} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.driverLicenseState, value)} />
                <FTextField field={section.getDriverLicenseNumber()} width={300} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.driverLicenseNumber, value)} />
                <FSelectField field={section.getDriverLicenseClass()} load={loadLicenseClassOptions} format="valueOnly" width={80} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.driverLicenseClass, value)} />
                <FBorder width={120} borderEdges={["left", "top", "right"]}>
                    <FFormStackPanel direction="vertical">
                        <FLabel fontSize="6">CDL</FLabel>
                        <FBorder border="hidden" contentJustify="evenly">
                            {/* one answer to one question, so drawn as radios; picking one clears the other */}
                            <FCheckboxField type="radio" field={section.getCommercialDriverLicenseYes()} onChange={() => binding.update({ update: current => current.selectCommercialDriverLicense(current.commercialDriverLicenseYes) })} />
                            <FCheckboxField type="radio" field={section.getCommercialDriverLicenseNo()} onChange={() => binding.update({ update: current => current.selectCommercialDriverLicense(current.commercialDriverLicenseNo) })} />
                        </FBorder>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FSelectField field={section.getRace()} load={loadRaceOptions} format="valueOnly" width={56} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.race, value)} />
                <FSelectField field={section.getSex()} load={loadGenderOptions} format="valueOnly" width={56} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.sex, value)} />
                <FTextField field={section.getDateOfBirth()} mask={s438DateMask} width={100} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.dateOfBirth, value)} />
                <FTextField field={section.getHeight()} width={80} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.height, value)} />
                <FNumberField field={section.getWeight()} width={80} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.weight, value)} />
                <FSelectField field={section.getHairColor()} load={loadHairColorOptions} format="valueOnly" width={108} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.hairColor, value)} />
                <FSelectField field={section.getEyeColor()} load={loadEyeColorOptions} format="valueOnly" width={108} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.eyeColor, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
