import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FLabel, FSection, FTextField } from "@forms/core";

import { HeaderSectionModel } from "../../models/collision-page/header-section";

interface IHeaderSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<HeaderSectionModel>;
}

/** The demo crash report's title and the report number the host deals. */
export const HeaderSection = memo(function HeaderSection({ binding }: IHeaderSectionProps): React.JSX.Element {
    const section = useSection<HeaderSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <div className="w-100 d-flex align-items-center">
                    <FLabel fontSize="4"><span className="fw-bold">DEMO CRASH REPORT</span></FLabel>
                </div>
                <FTextField field={section.getReportNumber()} width={240} borderEdges={["top", "left", "right"]} disabled onChange={(value) => binding.setValue(section.reportNumber, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
