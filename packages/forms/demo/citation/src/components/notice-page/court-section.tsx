import React, { memo } from "react";
import { dateMask, timeMask, useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { CourtSectionModel } from "../../models/notice-page/court-section";

interface ICourtSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<CourtSectionModel>;
}

/** The court the violator answers to, and when. */
export const CourtSection = memo(function CourtSection({ binding }: ICourtSectionProps): React.JSX.Element {
    const section = useSection<CourtSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <div className="w-100"><FTextField height={44} field={section.getCourtName()} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.courtName, value)} /></div>
                <FTextField field={section.getCourtDate()} mask={dateMask("yyyy-MM-dd")} width={140} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.courtDate, value)} />
                <FTextField field={section.getCourtTime()} mask={timeMask("HHmm")} width={110} borderEdges={["top", "left", "right", "bottom"]} onChange={(value) => binding.setValue(section.courtTime, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
