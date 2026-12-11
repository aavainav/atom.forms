import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FSection, FTextField, FLabel } from "@forms/core";

import { HeaderSectionModel } from "../../models/collision-page/header-section";
import { tr310DateMask, tr310TimeMask } from "../../models/tr310-formats";

interface IHeaderSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<HeaderSectionModel>;
}

/** Defines the header of the TR-310, carrying the page numbering, the report number, and the times the report records. */
export const HeaderSection = memo(function HeaderSection({ binding }: IHeaderSectionProps): React.JSX.Element {
    const section = useSection<HeaderSectionModel>(binding);

    return (
        <FSection>
            <FFormStackPanel direction="horizontal" contentJustify="between">
                <FLabel fontSize="3" fontWeight="bold" textColor="danger">ORIGINAL</FLabel>
                <FLabel fontWeight="bold">South Carolina Police Department</FLabel>
            </FFormStackPanel>
            <FFormStackPanel height={88} direction="horizontal">
                <FFormStackPanel direction="vertical">
                    <FBorder background="gray" borderEdges={["top", "left"]} height={20}>
                        <FLabel fontWeight="bold" textAlignment="center">SCDPS/OHS & SCDMV USE</FLabel>
                    </FBorder>
                    {/* the host deals the number and keeps the version, and the form counts the pages and units, so none is typed */}
                    <FFormStackPanel direction="horizontal">
                        <FTextField field={section.getCrashReportNumber()} width={220} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.crashReportNumber, value)} />
                        <FTextField field={section.getVersion()} width={60} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.version, value)} />
                    </FFormStackPanel>
                </FFormStackPanel>

                <FFormStackPanel direction="vertical">
                    <FFormStackPanel direction="horizontal">
                        <FTextField field={section.getPageNumber()} width={60} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.pageNumber, value)} />
                        <FTextField field={section.getPageCount()} width={60} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.pageCount, value)} />
                    </FFormStackPanel>
                    <FTextField field={section.getUnitCount()} height={44} width={120} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.unitCount, value === "" ? null : Number(value))} />
                </FFormStackPanel>

                <FBorder background="gray" borderEdges={["top", "left"]} width={172}>
                    <FFormStackPanel direction="vertical">
                        <FLabel fontWeight="bold" textAlignment="center">TR-310</FLabel>
                        <FLabel fontWeight="bold" textAlignment="center">SOUTH CAROLINA</FLabel>
                        <FLabel fontWeight="bold" textAlignment="center">TRAFFIC COLLISION</FLabel>
                        <FLabel fontWeight="bold" textAlignment="center">REPORT FORM</FLabel>
                        <FLabel textAlignment="center">Rev. 7/2024</FLabel>
                    </FFormStackPanel>
                </FBorder>

                <FFormStackPanel direction="vertical">
                    <FTextField field={section.getAmended()} height={44} width={96} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.amended, value)} />
                    <FTextField field={section.getCorrected()} height={44} width={96} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.corrected, value)} />
                </FFormStackPanel>

                {/* each is a date over its time, one box on paper: the time takes no label or top border, its placeholder saying what it is */}
                <FFormStackPanel direction="vertical">
                    <FTextField field={section.getOfficerNotifiedDate()} mask={tr310DateMask} placeholder="MM/DD/YYYY" height={44} width={104} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.officerNotifiedDate, value)} />
                    <FTextField field={section.getOfficerNotifiedTime()} mask={tr310TimeMask} placeholder="HHMM" showLabel={false} height={44} width={104} borderEdges={["left"]} onChange={(value) => binding.setValue(section.officerNotifiedTime, value)} />
                </FFormStackPanel>
                <FFormStackPanel direction="vertical">
                    <FTextField field={section.getOfficerArrivedDate()} mask={tr310DateMask} placeholder="MM/DD/YYYY" height={44} width={96} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.officerArrivedDate, value)} />
                    <FTextField field={section.getOfficerArrivedTime()} mask={tr310TimeMask} placeholder="HHMM" showLabel={false} height={44} width={96} borderEdges={["left"]} onChange={(value) => binding.setValue(section.officerArrivedTime, value)} />
                </FFormStackPanel>
                <FFormStackPanel direction="vertical">
                    <FTextField field={section.getRoadwayClearedDate()} mask={tr310DateMask} placeholder="MM/DD/YYYY" height={44} width={104} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.roadwayClearedDate, value)} />
                    <FTextField field={section.getRoadwayClearedTime()} mask={tr310TimeMask} placeholder="HHMM" showLabel={false} height={44} width={104} borderEdges={["left", "right"]} onChange={(value) => binding.setValue(section.roadwayClearedTime, value)} />
                </FFormStackPanel>
            </FFormStackPanel>
        </FSection>
    );
});
