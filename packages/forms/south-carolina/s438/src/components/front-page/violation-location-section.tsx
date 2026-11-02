import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

import { ViolationLocationSectionModel } from "../../models/front-page/violation-location-section";
import { s438LatitudeMask, s438LongitudeMask } from "../../models/s438-formats";
import { IS438CitationService } from "../../services";

interface IViolationLocationSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<ViolationLocationSectionModel>;
}

/** Defines the violation location section for the front page of the S438 citation form. */
export default memo(function ViolationLocationSection({ binding }: IViolationLocationSectionProps): React.JSX.Element {
    const section = useSection<ViolationLocationSectionModel>(binding);
    const s438CitationService = useService<IS438CitationService>(IS438CitationService);

    const loadCountyOptions = useCallback(() => s438CitationService.getCountyOptions(), [s438CitationService]);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getLocation()} width={392} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.violationLocation, value)} />
                <FSelectField field={section.getCounty()} load={loadCountyOptions} format="descriptionOnly" width={196} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.violationLocationCounty, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getLatitude()} mask={s438LatitudeMask} width={196} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.violationLocationLatitude, value)} />
                <FTextField field={section.getLongitude()} mask={s438LongitudeMask} width={196} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.violationLocationLongitude, value)} />
                <FTextField field={section.getCity()} width={196} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.violationLocationCity, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
