import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FLabel, FSection, FShowIn, FTextField } from "@forms/core";

import { HeaderSectionModel } from "../../models/warning-page/header-section";

interface IHeaderSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<HeaderSectionModel>;
}

/** The top of the warning: the demo warning's title, and the number the host deals it, which nobody types. */
export const HeaderSection = memo(function HeaderSection({ binding }: IHeaderSectionProps): React.JSX.Element {
    const section = useSection<HeaderSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <FShowIn layout="paper">
                    <div className="w-100 d-flex align-items-center">
                        <FLabel fontSize="4"><span className="fw-bold">DEMO WARNING</span></FLabel>
                    </div>
                </FShowIn>
                <FTextField
                    field={section.getWarningNumber()}
                    borderEdges={["top", "left", "right"]}
                    // the host's number, which nobody may change
                    disabled
                    width={200}
                    onChange={(value) => binding.setValue(section.warningNumber, value)}
                />
            </FFormStackPanel>
        </FSection>
    );
});
