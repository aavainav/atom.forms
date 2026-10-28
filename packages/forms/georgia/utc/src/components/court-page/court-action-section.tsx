import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { CourtActionSectionModel } from "../../models/court-page/court-action-section";

interface ICourtActionSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<CourtActionSectionModel>;
}

/** Defines the "Court Action and Other Orders" block at the head of the court's copy. */
export const CourtActionSection = memo(function CourtActionSection({ binding }: ICourtActionSectionProps): React.JSX.Element {
    const section = useSection<CourtActionSectionModel>(binding);
    const date = section.getDate();
    const complaintFiled = section.getComplaintFiled();
    const bailFixed = section.getBailFixed();
    const cashDeposit = section.getCashDeposit();
    const bailTakenBySignature = section.getBailTakenBySignature();
    const bailGivenBySignature = section.getBailGivenBySignature();
    const fineAmount = section.getFineAmount();
    const clerkSignature = section.getClerkSignature();
    const firstContinuance = section.getFirstContinuance();
    const firstContinuanceReason = section.getFirstContinuanceReason();
    const secondContinuance = section.getSecondContinuance();
    const secondContinuanceReason = section.getSecondContinuanceReason();
    const warrantIssued = section.getWarrantIssued();
    const warrantServed = section.getWarrantServed();
    const waivesTrialByJury = section.getWaivesTrialByJury();
    const arraignmentPlea = section.getArraignmentPlea();

    return (
        <FSection binding={binding}>
            <div className="text-center fw-bold mt-3">COURT ACTION AND OTHER ORDERS</div>
            <FBorder border="visible">
                <p className="small m-3">
                    The within complaint has been examined and there is probable cause for filing the same. Leave is hereby granted to
                    file the complaint.
                </p>
            </FBorder>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={date} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.date, value)} /></div>
                <div className="w-100"><FTextField field={complaintFiled} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.complaintFiled, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={bailFixed} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.bailFixed, value)} /></div>
                <div className="w-100"><FTextField field={cashDeposit} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.cashDeposit, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={bailTakenBySignature} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.bailTakenBySignature, value)} /></div>
                <div className="w-100"><FTextField field={bailGivenBySignature} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.bailGivenBySignature, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={fineAmount} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.fineAmount, value)} /></div>
                <div className="w-100"><FTextField field={clerkSignature} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.clerkSignature, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={firstContinuance} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.firstContinuance, value)} /></div>
                <div className="w-100"><FTextField field={firstContinuanceReason} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.firstContinuanceReason, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={secondContinuance} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.secondContinuance, value)} /></div>
                <div className="w-100"><FTextField field={secondContinuanceReason} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.secondContinuanceReason, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={warrantIssued} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.warrantIssued, value)} /></div>
                <div className="w-100"><FTextField field={warrantServed} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.warrantServed, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={waivesTrialByJury} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.waivesTrialByJury, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={arraignmentPlea} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.arraignmentPlea, value)} /></div>
            </FFormStackPanel>
        </FSection>
    );
});
