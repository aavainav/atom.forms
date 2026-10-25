import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { OfficerSectionModel } from "../../models/record-page/officer-section";
import { publicContactOrWarningSccjaNumberMask } from "../../models/public-contact-or-warning-formats";

interface IOfficerSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<OfficerSectionModel>;
}

/** Defines the officer section of the public contact/warning record. */
export const OfficerSection = memo(function OfficerSection({ binding }: IOfficerSectionProps): React.JSX.Element {
    const section = useSection<OfficerSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal" height={44}>
                <FTextField field={section.getIssuedBy()} borderEdges={["top", "bottom"]} width={373} onChange={(value) => binding.setValue(section.issuedBy, value)} />
                <FTextField field={section.getRank()} borderEdges={["left", "top", "bottom"]} width={100} onChange={(value) => binding.setValue(section.rank, value)} />
                <FTextField field={section.getScCjaNumber()} mask={publicContactOrWarningSccjaNumberMask} borderEdges={["left", "top", "bottom"]} width={115} onChange={(value) => binding.setValue(section.scCjaNumber, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
