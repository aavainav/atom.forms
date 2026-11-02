import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, zipCodeMask, ISectionBinding, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

import { TrialCourtSectionModel } from "../../models/trial-page/court-section";
import { s438DateMask, s438TimeMask } from "../../models/s438-formats";
import { IS438CitationService } from "../../services";

interface ITrialCourtSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<TrialCourtSectionModel>;
}

/** Defines the trial court section for the trial page of the S438 citation form. */
export default memo(function TrialCourtSection({ binding }: ITrialCourtSectionProps): React.JSX.Element {
    const section = useSection<TrialCourtSectionModel>(binding);
    const s438CitationService = useService<IS438CitationService>(IS438CitationService);

    const loadStateOptions = useCallback(() => s438CitationService.getStateOptions(), [s438CitationService]);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getCourtName()} width={294} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.courtName, value)} />
                <FTextField field={section.getStreetAddress()} width={294} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.streetAddress, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getDateOfTrial()} mask={s438DateMask} width={118} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.dateOfTrial, value)} />
                <FTextField field={section.getTimeOfTrial()} mask={s438TimeMask} width={118} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.timeOfTrial, value)} />
                <FTextField field={section.getCity()} width={118} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.city, value)} />
                <FSelectField field={section.getState()} load={loadStateOptions} format="valueOnly" width={117} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.state, value)} />
                <FTextField field={section.getZipCode()} mask={zipCodeMask} width={117} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.zipCode, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
