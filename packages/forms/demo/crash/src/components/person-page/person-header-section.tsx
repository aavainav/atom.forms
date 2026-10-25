import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FLabel, FSection, FTextField } from "@forms/core";

import { PersonHeaderSectionModel } from "../../models/person-page/person-header-section";

interface IPersonHeaderSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<PersonHeaderSectionModel>;
}

/** Which person of which unit the page records. The form numbers both, so their boxes are closed; the link to the unit is never drawn. */
export const PersonHeaderSection = memo(function PersonHeaderSection({ binding }: IPersonHeaderSectionProps): React.JSX.Element {
    const section = useSection<PersonHeaderSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <div className="w-100 d-flex align-items-center">
                    <FLabel fontSize="4"><span className="fw-bold">PERSON</span></FLabel>
                </div>
                <FTextField field={section.getPersonNumber()} disabled width={120} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.personNumber, value)} />
                <FTextField field={section.getUnitNumber()} disabled width={120} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.unitNumber, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
