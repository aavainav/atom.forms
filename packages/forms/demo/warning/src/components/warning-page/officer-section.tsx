import React, { memo } from "react";
import { dateMask, timeMask, useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { OfficerSectionModel } from "../../models/warning-page/officer-section";

interface IOfficerSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<OfficerSectionModel>;
}

/** The officer issuing the warning, and when it was issued; the last row of the page, so it closes the border. */
export const OfficerSection = memo(function OfficerSection({ binding }: IOfficerSectionProps): React.JSX.Element {
    const section = useSection<OfficerSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <div className="w-100"><FTextField height={44} field={section.getOfficerName()} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.officerName, value)} /></div>
                <FTextField field={section.getBadgeNumber()} width={140} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.badgeNumber, value)} />
                {/* stamped as the warning is issued, so nobody types them */}
                <FTextField field={section.getIssuedDate()} mask={dateMask("yyyy-MM-dd")} disabled width={120} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.issuedDate, value)} />
                <FTextField field={section.getIssuedTime()} mask={timeMask("HHmm")} disabled width={90} borderEdges={["top", "left", "right", "bottom"]} onChange={(value) => binding.setValue(section.issuedTime, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
