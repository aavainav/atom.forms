import React, { memo } from "react";
import { useSectionCollection, ISectionCollectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FSectionRow, FShowIn, FTextField } from "@forms/core";

import { ViolationsSectionModel } from "../../models/unit-page/violations-section";

interface IViolationsSectionProps {
    /** Binds the violation rows to the form controller, supplying each row's current values and applying changes back to the form. */
    readonly binding: ISectionCollectionBinding<ViolationsSectionModel>;
}

/** The charges written against the unit's driver, a row each: the statute and the charge as written. */
export const ViolationsSection = memo(function ViolationsSection({ binding }: IViolationsSectionProps): React.JSX.Element {
    const rows = useSectionCollection<ViolationsSectionModel>(binding).getSections<ViolationsSectionModel>().map((_, index) => binding.getSection(index));

    return (
        <FSection binding={binding}>
            {/* the section's title on a black band, as the paper form draws it */}
            <FShowIn layout="paper">
                <FBorder background="black" borderEdges={["top", "left", "right"]}>
                    <FLabel fontSize="6" padding={{ bottom: 2, top: 2 }} textAlignment="center" textColor="white"><span className="fw-bold">VIOLATIONS</span></FLabel>
                </FBorder>
            </FShowIn>
            {rows.map((row, index) => {
                const section = row.get();
                // the last row closes the border
                const bottom = index === rows.length - 1 ? ["bottom" as const] : [];

                return (
                    <FSectionRow key={index} index={index}>
                        <FFormStackPanel height={44} direction="horizontal">
                            <FTextField field={section.getStatute()} width={220} borderEdges={["top", "left", ...bottom]} onChange={(value) => row.setValue(section.statute, value)} />
                            <div className="w-100"><FTextField height={44} field={section.getCharge()} borderEdges={["top", "left", "right", ...bottom]} onChange={(value) => row.setValue(section.charge, value)} /></div>
                        </FFormStackPanel>
                    </FSectionRow>
                );
            })}
        </FSection>
    );
});
