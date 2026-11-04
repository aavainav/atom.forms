import React, { memo } from "react";
import { dateMask, timeMask, useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FShowIn, FTextField } from "@forms/core";

import { StopSectionModel } from "../../models/warning-page/stop-section";

interface IStopSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<StopSectionModel>;
}

/** When and where the person was stopped. */
export const StopSection = memo(function StopSection({ binding }: IStopSectionProps): React.JSX.Element {
    const section = useSection<StopSectionModel>(binding);

    return (
        <FSection binding={binding}>
            {/* the section's title on a black band, as the paper form draws it */}
            <FShowIn layout="paper">
                <FBorder background="black" borderEdges={["top", "left", "right"]}>
                    <FLabel fontSize="6" padding={{ bottom: 2, top: 2 }} textAlignment="center" textColor="white"><span className="fw-bold">STOP</span></FLabel>
                </FBorder>
            </FShowIn>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getDate()} mask={dateMask("yyyy-MM-dd")} width={120} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.date, value)} />
                <FTextField field={section.getTime()} mask={timeMask("HHmm")} width={80} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.time, value)} />
                <div className="w-100"><FTextField height={44} field={section.getLocation()} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.location, value)} /></div>
            </FFormStackPanel>
        </FSection>
    );
});
