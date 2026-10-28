import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { CourtSectionModel } from "../../models/citation-page/court-section";

interface ICourtSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<CourtSectionModel>;
}

/** The court section of the citation page. Court name and address are preprinted, not filled in, so they're rendered as text here and the section carries no field for them. */
export const CourtSection = memo(function CourtSection({ binding }: ICourtSectionProps): React.JSX.Element {
    const section = useSection<CourtSectionModel>(binding);
    const date = section.getDate();
    const time = section.getTime();

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <FTextField field={date} type="date" width={160} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.date, value)} />
                <FTextField field={time} width={160} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.time, value)} />
            </FFormStackPanel>
            <div className="text-center fw-bold mt-3">
                <div>OKLAHOMA CITY MUNICIPAL COURT</div>
                <div>701 COUCH DRIVE, OKLAHOMA CITY, OK 73102</div>
            </div>
        </FSection>
    );
});
