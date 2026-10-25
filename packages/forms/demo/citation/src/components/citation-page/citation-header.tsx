import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FLabel, FSection, FShowIn, FTextField } from "@forms/core";

import { ChargeSectionModel } from "../../models/citation-page/charge-section";

interface ICitationHeaderProps {
    /** Binds the page's charge, whose citation number the header shows. */
    readonly binding: ISectionBinding<ChargeSectionModel>;
}

/** The top of a citation page: the demo citation's title, and the number this page's charge is issued under, which the host deals and nobody types. */
export const CitationHeader = memo(function CitationHeader({ binding }: ICitationHeaderProps): React.JSX.Element {
    const section = useSection<ChargeSectionModel>(binding);

    // marked with the charge, so the wizard shows the number at the top of the charge's step
    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <FShowIn layout="paper">
                    <div className="w-100 d-flex align-items-center">
                        <FLabel fontSize="4"><span className="fw-bold">DEMO CITATION</span></FLabel>
                    </div>
                </FShowIn>
                <FTextField
                    field={section.getCitationNumber()}
                    borderEdges={["top", "left", "right"]}
                    // the host's number, which nobody may change
                    disabled
                    width={200}
                    onChange={(value) => binding.setValue(section.citationNumber, value)}
                />
            </FFormStackPanel>
        </FSection>
    );
});
