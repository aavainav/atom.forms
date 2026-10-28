import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FCheckboxField, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { OffenseSectionModel } from "../../models/citation-page/offense-section";

interface IOffenseSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<OffenseSectionModel>;
}

/** Defines the offense, companion case and remarks boxes of Section II. */
export const OffenseSection = memo(function OffenseSection({ binding }: IOffenseSectionProps): React.JSX.Element {
    const section = useSection<OffenseSectionModel>(binding);
    const description = section.getDescription();
    const codeSection = section.getCodeSection();
    const stateLaw = section.getStateLaw();
    const localOrdinance = section.getLocalOrdinance();
    const companionCaseYes = section.getCompanionCaseYes();
    const companionCaseNo = section.getCompanionCaseNo();
    const companionCitation = section.getCompanionCitation();
    const remarks = section.getRemarks();

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={description} height={80} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.description, value)} /></div>
                <div className="w-100"><FTextField field={codeSection} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.codeSection, value)} /></div>
            </FFormStackPanel>
            <FBorder border="visible">
                <div className="p-2">
                    <FCheckboxField field={stateLaw} type="radio" onChange={() => binding.update({ update: (current) => current.selectAuthority(current.stateLaw) })} />
                    <FCheckboxField field={localOrdinance} type="radio" onChange={() => binding.update({ update: (current) => current.selectAuthority(current.localOrdinance) })} />
                </div>
            </FBorder>
            <FBorder border="visible">
                <div className="p-2">
                    <span className="small fw-bold me-2">COMPANION CASE</span>
                    <FCheckboxField field={companionCaseYes} type="radio" onChange={() => binding.update({ update: (current) => current.selectCompanionCase(current.companionCaseYes) })} />
                    <FCheckboxField field={companionCaseNo} type="radio" onChange={() => binding.update({ update: (current) => current.selectCompanionCase(current.companionCaseNo) })} />
                </div>
            </FBorder>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={companionCitation} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.companionCitation, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={remarks} height={60} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.remarks, value)} /></div>
            </FFormStackPanel>
        </FSection>
    );
});
