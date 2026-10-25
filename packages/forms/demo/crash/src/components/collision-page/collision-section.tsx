import React, { memo } from "react";
import { dateMask, timeMask, useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FShowIn, FTextField } from "@forms/core";

import { CollisionSectionModel } from "../../models/collision-page/collision-section";

interface ICollisionSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<CollisionSectionModel>;
}

/** When and where the collision happened; the form stamps today's date, closed, and the time, which the officer may correct. */
export const CollisionSection = memo(function CollisionSection({ binding }: ICollisionSectionProps): React.JSX.Element {
    const section = useSection<CollisionSectionModel>(binding);

    return (
        <FSection binding={binding}>
            {/* the section's title on a black band, as the paper form draws it */}
            <FShowIn layout="paper">
                <FBorder background="black" borderEdges={["top", "left", "right"]}>
                    <FLabel fontSize="6" padding={{ bottom: 2, top: 2 }} textAlignment="center" textColor="white"><span className="fw-bold">COLLISION</span></FLabel>
                </FBorder>
            </FShowIn>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getDate()} mask={dateMask("yyyy-MM-dd")} width={140} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.date, value)} />
                <FTextField field={section.getTime()} mask={timeMask("HHmm")} width={100} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.time, value)} />
                <div className="w-100"><FTextField height={44} field={section.getLocation()} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.location, value)} /></div>
                <FTextField field={section.getCity()} width={240} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.city, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
