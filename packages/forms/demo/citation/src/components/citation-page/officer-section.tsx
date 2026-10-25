import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { OfficerSectionModel } from "../../models/citation-page/officer-section";

interface IOfficerSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<OfficerSectionModel>;
}

/** The officer issuing the citation, shared by every citation page; the last row of the page, so it closes the border. */
export const OfficerSection = memo(function OfficerSection({ binding }: IOfficerSectionProps): React.JSX.Element {
    const section = useSection<OfficerSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <div className="w-100"><FTextField height={44} field={section.getOfficerName()} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.officerName, value)} /></div>
                <FTextField field={section.getBadgeNumber()} width={160} borderEdges={["top", "left", "right", "bottom"]} onChange={(value) => binding.setValue(section.badgeNumber, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
