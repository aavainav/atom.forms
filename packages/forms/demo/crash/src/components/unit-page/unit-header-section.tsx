import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FLabel, FSection, FTextField } from "@forms/core";

import { UnitHeaderSectionModel } from "../../models/unit-page/unit-header-section";

interface IUnitHeaderSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<UnitHeaderSectionModel>;
}

/** Which unit the page records. The form numbers it, so its box is closed; the page's own id is never drawn. */
export const UnitHeaderSection = memo(function UnitHeaderSection({ binding }: IUnitHeaderSectionProps): React.JSX.Element {
    const section = useSection<UnitHeaderSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <div className="w-100 d-flex align-items-center">
                    <FLabel fontSize="4"><span className="fw-bold">UNIT</span></FLabel>
                </div>
                <FTextField field={section.getUnitNumber()} disabled width={120} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.unitNumber, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
