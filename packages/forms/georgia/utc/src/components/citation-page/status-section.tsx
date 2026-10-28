import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FCheckboxField, FFormStackPanel, FSection } from "@forms/core";

import { StatusSectionModel } from "../../models/citation-page/status-section";

interface IStatusSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<StatusSectionModel>;
}

/** Defines the CDL, accident, injuries and fatalities row at the foot of Section I. */
export const StatusSection = memo(function StatusSection({ binding }: IStatusSectionProps): React.JSX.Element {
    const section = useSection<StatusSectionModel>(binding);
    const cdlYes = section.getCdlYes();
    const cdlNo = section.getCdlNo();
    const accidentYes = section.getAccidentYes();
    const accidentNo = section.getAccidentNo();
    const injuriesYes = section.getInjuriesYes();
    const injuriesNo = section.getInjuriesNo();
    const fatalitiesYes = section.getFatalitiesYes();
    const fatalitiesNo = section.getFatalitiesNo();

    return (
        <FSection binding={binding}>
            <FBorder border="visible">
                <FFormStackPanel direction="horizontal">
                    <div className="p-2">
                        <span className="small fw-bold me-2">CDL</span>
                        <FCheckboxField field={cdlYes} type="radio" onChange={() => binding.update({ update: (current) => current.selectCdl(current.cdlYes) })} />
                        <FCheckboxField field={cdlNo} type="radio" onChange={() => binding.update({ update: (current) => current.selectCdl(current.cdlNo) })} />
                    </div>
                    <div className="p-2">
                        <span className="small fw-bold me-2">ACCIDENT</span>
                        <FCheckboxField field={accidentYes} type="radio" onChange={() => binding.update({ update: (current) => current.selectAccident(current.accidentYes) })} />
                        <FCheckboxField field={accidentNo} type="radio" onChange={() => binding.update({ update: (current) => current.selectAccident(current.accidentNo) })} />
                    </div>
                    <div className="p-2">
                        <span className="small fw-bold me-2">INJURIES</span>
                        <FCheckboxField field={injuriesYes} type="radio" onChange={() => binding.update({ update: (current) => current.selectInjuries(current.injuriesYes) })} />
                        <FCheckboxField field={injuriesNo} type="radio" onChange={() => binding.update({ update: (current) => current.selectInjuries(current.injuriesNo) })} />
                    </div>
                    <div className="p-2">
                        <span className="small fw-bold me-2">FATALITIES</span>
                        <FCheckboxField field={fatalitiesYes} type="radio" onChange={() => binding.update({ update: (current) => current.selectFatalities(current.fatalitiesYes) })} />
                        <FCheckboxField field={fatalitiesNo} type="radio" onChange={() => binding.update({ update: (current) => current.selectFatalities(current.fatalitiesNo) })} />
                    </div>
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
