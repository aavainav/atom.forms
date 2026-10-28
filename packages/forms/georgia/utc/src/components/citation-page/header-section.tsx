import React, { memo } from "react";
import { useSection, ISectionBinding, FCheckboxField, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { HeaderSectionModel } from "../../models/citation-page/header-section";

interface IHeaderSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<HeaderSectionModel>;
}

/** Defines the header of the Georgia uniform traffic citation, above Section I. */
export const HeaderSection = memo(function HeaderSection({ binding }: IHeaderSectionProps): React.JSX.Element {
    const section = useSection<HeaderSectionModel>(binding);
    const cicaNumber = section.getCicaNumber();
    const ncicNumber = section.getNcicNumber();
    const citationNumber = section.getCitationNumber();
    const month = section.getMonth();
    const day = section.getDay();
    const year = section.getYear();
    const hour = section.getHour();
    const minute = section.getMinute();
    const am = section.getAm();
    const pm = section.getPm();

    return (
        <FSection binding={binding}>
            <div className="text-center fw-bold mt-3">
                <div>GEORGIA</div>
                <div>UNIFORM TRAFFIC CITATION, SUMMONS, AND ACCUSATION</div>
                <div className="small fw-normal">CITY OF ATLANTA - DEPARTMENT OF POLICE</div>
            </div>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={cicaNumber} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.cicaNumber, value)} /></div>
                <div className="w-100"><FTextField field={ncicNumber} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.ncicNumber, value)} /></div>
                <div className="w-100"><FTextField field={citationNumber} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.citationNumber, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <FTextField field={month} width={130} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.month, value)} />
                <FTextField field={day} width={90} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.day, value)} />
                <FTextField field={year} width={90} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.year, value)} />
                <FTextField field={hour} label="At" width={90} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.hour, value)} />
                <FTextField field={minute} width={90} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.minute, value)} />
                <div className="p-2">
                    <FCheckboxField field={am} type="radio" onChange={() => binding.update({ update: (current) => current.selectMeridiem(current.am) })} />
                    <FCheckboxField field={pm} type="radio" onChange={() => binding.update({ update: (current) => current.selectMeridiem(current.pm) })} />
                </div>
            </FFormStackPanel>
        </FSection>
    );
});
