import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

import { RecordSectionModel } from "../../models/detail-page/record-section";
import { IOKParkingService } from "../../services";

interface IRecordSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<RecordSectionModel>;
}

/** Defines the record section of the Oklahoma City parking violation form's detail page. */
export const RecordSection = memo(function RecordSection({ binding }: IRecordSectionProps): React.JSX.Element {
    const section = useSection<RecordSectionModel>(binding);
    const okParkingService = useService<IOKParkingService>(IOKParkingService);

    const citationNumber = section.getCitationNumber();
    const county = section.getCounty();
    const beat = section.getBeat();
    const tribe = section.getTribe();
    const voidReason = section.getVoidReason();

    const loadCountyOptions = useCallback(() => okParkingService.getCountyOptions(), [okParkingService]);

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <FTextField field={citationNumber} width={260} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.citationNumber, value)} />
                <FSelectField field={county} load={loadCountyOptions} width={220} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.county, value)} />
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <FTextField field={beat} width={130} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.beat, value)} />
                <FTextField field={tribe} width={200} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.tribe, value)} />
                <div className="w-100">
                    <FTextField field={voidReason} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.voidReason, value)} />
                </div>
            </FFormStackPanel>
        </FSection>
    );
});
