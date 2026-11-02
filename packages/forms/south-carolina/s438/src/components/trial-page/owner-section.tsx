import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, zipCodeMask, ISectionBinding, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

import { TrialOwnerSectionModel } from "../../models/trial-page/owner-section";
import { IS438CitationService } from "../../services";

interface ITrialOwnerSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<TrialOwnerSectionModel>;
}

/** Defines the vehicle owner section for the trial page of the S438 citation form. */
export default memo(function TrialOwnerSection({ binding }: ITrialOwnerSectionProps): React.JSX.Element {
    const section = useSection<TrialOwnerSectionModel>(binding);
    const s438CitationService = useService<IS438CitationService>(IS438CitationService);

    const loadStateOptions = useCallback(() => s438CitationService.getStateOptions(), [s438CitationService]);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getFirstName()} width={196} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.firstName, value)} />
                <FTextField field={section.getMiddleName()} width={196} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.middleName, value)} />
                <FTextField field={section.getLastName()} width={196} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.lastName, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getStreetAddress()} width={196} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.streetAddress, value)} />
                <FTextField field={section.getCity()} width={147} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.city, value)} />
                <FSelectField field={section.getState()} load={loadStateOptions} format="valueOnly" width={98} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.state, value)} />
                <FTextField field={section.getZipCode()} mask={zipCodeMask} width={147} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.zipCode, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
