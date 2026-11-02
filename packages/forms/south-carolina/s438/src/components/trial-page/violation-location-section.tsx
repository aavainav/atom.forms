import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

import { TrialViolationLocationSectionModel } from "../../models/trial-page/violation-location-section";
import { s438LatitudeMask, s438LongitudeMask } from "../../models/s438-formats";
import { IS438CitationService } from "../../services";

interface ITrialViolationLocationSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<TrialViolationLocationSectionModel>;
}

/** Defines the violation location section for the trial page of the S438 citation form. */
export default memo(function TrialViolationLocationSection({ binding }: ITrialViolationLocationSectionProps): React.JSX.Element {
    const section = useSection<TrialViolationLocationSectionModel>(binding);
    const s438CitationService = useService<IS438CitationService>(IS438CitationService);

    const loadCountyOptions = useCallback(() => s438CitationService.getCountyOptions(), [s438CitationService]);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getLocation()} width={392} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.location, value)} />
                <FSelectField field={section.getCounty()} load={loadCountyOptions} format="descriptionOnly" width={196} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.county, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getLatitude()} mask={s438LatitudeMask} width={196} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.latitude, value)} />
                <FTextField field={section.getLongitude()} mask={s438LongitudeMask} width={196} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.longitude, value)} />
                <FTextField field={section.getCity()} width={196} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.city, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
