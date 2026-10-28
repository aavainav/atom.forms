import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FCheckboxField, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { DuiSectionModel } from "../../models/citation-page/dui-section";

interface IDuiSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<DuiSectionModel>;
}

/** Defines the DUI boxes of Section II of the Georgia uniform traffic citation. */
export const DuiSection = memo(function DuiSection({ binding }: IDuiSectionProps): React.JSX.Element {
    const section = useSection<DuiSectionModel>(binding);
    const charged = section.getCharged();
    const testBlood = section.getTestBlood();
    const testBreath = section.getTestBreath();
    const testUrine = section.getTestUrine();
    const testOther = section.getTestOther();
    const testResults = section.getTestResults();
    const testAdministeredBy = section.getTestAdministeredBy();

    return (
        <FSection binding={binding}>
            <FBorder border="visible">
                <div className="p-2">
                    <FCheckboxField field={charged} onChange={(checked) => binding.setValue(section.charged, checked)} />
                    <span className="small ms-2 me-2">Test Administered:</span>
                    <FCheckboxField field={testBlood} type="radio" onChange={() => binding.update({ update: (current) => current.selectTestAdministered(current.testBlood) })} />
                    <FCheckboxField field={testBreath} type="radio" onChange={() => binding.update({ update: (current) => current.selectTestAdministered(current.testBreath) })} />
                    <FCheckboxField field={testUrine} type="radio" onChange={() => binding.update({ update: (current) => current.selectTestAdministered(current.testUrine) })} />
                    <FCheckboxField field={testOther} type="radio" onChange={() => binding.update({ update: (current) => current.selectTestAdministered(current.testOther) })} />
                </div>
            </FBorder>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={testResults} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.testResults, value)} /></div>
                <div className="w-100"><FTextField field={testAdministeredBy} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.testAdministeredBy, value)} /></div>
            </FFormStackPanel>
        </FSection>
    );
});
