import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FCheckboxField, FFormStackPanel, FLabel, FSection, FShowIn, FTextField } from "@forms/core";

import { ReasonSectionModel } from "../../models/warning-page/reason-section";

interface IReasonSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<ReasonSectionModel>;
}

/** Why the person was stopped: any of the reasons, or another, written in once Other is checked. */
export const ReasonSection = memo(function ReasonSection({ binding }: IReasonSectionProps): React.JSX.Element {
    const section = useSection<ReasonSectionModel>(binding);
    const other = section.getOther();

    return (
        <FSection binding={binding}>
            {/* the section's title on a black band, as the paper form draws it */}
            <FShowIn layout="paper">
                <FBorder background="black" borderEdges={["top", "left", "right"]}>
                    <FLabel fontSize="6" padding={{ bottom: 2, top: 2 }} textAlignment="center" textColor="white"><span className="fw-bold">REASON FOR STOP (CHECK ALL THAT APPLY)</span></FLabel>
                </FBorder>
            </FShowIn>
            <FBorder borderEdges={["top", "left", "right"]}>
                <FFormStackPanel direction="horizontal">
                    <div className="w-100">
                        <div className="p-2">
                            <FCheckboxField field={section.getSpeeding()} onChange={(checked) => binding.setValue(section.speeding, checked)} />
                            <FCheckboxField field={section.getLaneUse()} onChange={(checked) => binding.setValue(section.laneUse, checked)} />
                        </div>
                    </div>
                    <div className="w-100">
                        <div className="p-2">
                            <FCheckboxField field={section.getEquipment()} onChange={(checked) => binding.setValue(section.equipment, checked)} />
                            <FCheckboxField field={section.getSeatBelt()} onChange={(checked) => binding.setValue(section.seatBelt, checked)} />
                        </div>
                    </div>
                </FFormStackPanel>
                <div className="ps-2 pb-2">
                    <FFormStackPanel direction="horizontal" height={22}>
                        <FCheckboxField field={other} onChange={(checked) => binding.setValue(section.other, checked)} />
                        <div className="w-100 ps-2">
                            <FTextField
                                field={section.getOtherSpecify()}
                                borderEdges={["bottom"]}
                                disabled={other.getValue() !== true}
                                inputPadding={0}
                                // paper's line follows Other, which names it
                                labelLayout="wizard"
                                onChange={(value) => binding.setValue(section.otherSpecify, value)}
                            />
                        </div>
                    </FFormStackPanel>
                </div>
            </FBorder>
        </FSection>
    );
});
