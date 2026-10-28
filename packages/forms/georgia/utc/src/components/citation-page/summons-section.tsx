import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FCheckboxField, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { SummonsSectionModel } from "../../models/citation-page/summons-section";

interface ISummonsSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<SummonsSectionModel>;
}

/** Defines Section IV (Summons) of the Georgia uniform traffic citation. */
export const SummonsSection = memo(function SummonsSection({ binding }: ISummonsSectionProps): React.JSX.Element {
    const section = useSection<SummonsSectionModel>(binding);
    const appearanceDay = section.getAppearanceDay();
    const appearanceMonth = section.getAppearanceMonth();
    const appearanceYear = section.getAppearanceYear();
    const hour = section.getHour();
    const minute = section.getMinute();
    const am = section.getAm();
    const pm = section.getPm();
    const courtName = section.getCourtName();
    const city = section.getCity();
    const copy = section.getCopy();
    const jail = section.getJail();
    const licenseDisplayedYes = section.getLicenseDisplayedYes();
    const licenseDisplayedNo = section.getLicenseDisplayedNo();
    const releaseTo = section.getReleaseTo();
    const signature = section.getSignature();

    return (
        <FSection binding={binding}>
            <div className="text-center fw-bold mt-3">SECTION IV - SUMMONS</div>
            <p className="small m-3 mb-1">You are hereby ordered to appear in court to answer this charge on the</p>
            <FFormStackPanel direction="horizontal">
                <FTextField field={appearanceDay} width={90} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.appearanceDay, value)} />
                <div className="w-100"><FTextField field={appearanceMonth} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.appearanceMonth, value)} /></div>
                <FTextField field={appearanceYear} width={90} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.appearanceYear, value)} />
                <FTextField field={hour} label="At" width={90} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.hour, value)} />
                <FTextField field={minute} width={90} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.minute, value)} />
                <div className="p-2">
                    <FCheckboxField field={am} type="radio" onChange={() => binding.update({ update: (current) => current.selectMeridiem(current.am) })} />
                    <FCheckboxField field={pm} type="radio" onChange={() => binding.update({ update: (current) => current.selectMeridiem(current.pm) })} />
                </div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={courtName} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.courtName, value)} /></div>
                <div className="w-100"><FTextField field={city} label="City (Georgia)" borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.city, value)} /></div>
            </FFormStackPanel>
            <FBorder border="visible">
                <div className="p-2">
                    <FCheckboxField field={copy} type="radio" onChange={() => binding.update({ update: (current) => current.selectDisposition(current.copy) })} />
                    <FCheckboxField field={jail} type="radio" onChange={() => binding.update({ update: (current) => current.selectDisposition(current.jail) })} />
                </div>
            </FBorder>
            <FBorder border="visible">
                <p className="small m-3">
                    <span className="fw-bold">NOTICE:</span> This citation shall constitute official notice to you that failure to appear
                    in Court at the date and time stated on this citation to dispose of the cited charges against you shall cause the
                    designated Court to forward your driver's license number to the Department of Driver Services, and your driver's
                    license may be suspended (Georgia Code 17-6-11 and 40-5-56). The suspension shall remain in effect until such time as
                    there is a satisfactory disposition in this matter or the Court notifies the Department of Driver Services.
                </p>
            </FBorder>
            <FBorder border="visible">
                <div className="p-2">
                    <span className="small fw-bold me-2">LICENSE DISPLAYED IN LIEU OF BAIL</span>
                    <FCheckboxField field={licenseDisplayedYes} type="radio" onChange={() => binding.update({ update: (current) => current.selectLicenseDisplayed(current.licenseDisplayedYes) })} />
                    <FCheckboxField field={licenseDisplayedNo} type="radio" onChange={() => binding.update({ update: (current) => current.selectLicenseDisplayed(current.licenseDisplayedNo) })} />
                </div>
            </FBorder>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={releaseTo} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.releaseTo, value)} /></div>
            </FFormStackPanel>
            <p className="small m-3 mb-1">Signature acknowledges service of this summons and receipt of copy of same.</p>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={signature} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.signature, value)} /></div>
            </FFormStackPanel>
        </FSection>
    );
});
