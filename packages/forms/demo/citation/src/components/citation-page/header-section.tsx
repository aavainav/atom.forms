import React from "react";
import { ISectionBinding, FFormStackPanel, FLabel, FSection, FTextField } from "@forms/core";

import { HeaderSectionModel } from "../../models/citation-page/header-section";

interface IHeaderSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<HeaderSectionModel>;
}

/** The demo citation's title and its number, which the host deals and locks. */
export const HeaderSection = ({ binding }: IHeaderSectionProps): React.JSX.Element => {
    const section = binding.get();

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <div className="w-100 d-flex align-items-center">
                    <FLabel fontSize="4"><span className="fw-bold">DEMO CITATION</span></FLabel>
                </div>
                <FTextField field={section.getCitationNumber()} width={200} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.citationNumber, value)} />
            </FFormStackPanel>
        </FSection>
    );
};
