import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FNumberField, FSection, FTextField } from "@forms/core";

import { ViolationInformationSectionModel } from "../../models/complaint-page/violation-information-section";
import { IOKTrafficService } from "../../services";
import { YesNoBox } from "../fields";

interface IViolationInformationSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<ViolationInformationSectionModel>;
}

/** Defines the violation information section of the Oklahoma City traffic citation form's complaint page. */
export const ViolationInformationSection = memo(function ViolationInformationSection({ binding }: IViolationInformationSectionProps): React.JSX.Element {
    const section = useSection<ViolationInformationSectionModel>(binding);
    const okTrafficService = useService<IOKTrafficService>(IOKTrafficService);

    const incidentNumber = section.getIncidentNumber();
    const offenseLevel = section.getOffenseLevel();
    const highFatalitySpeed = section.getHighFatalitySpeed();
    const actualSpeed = section.getActualSpeed();
    const speedLimit = section.getSpeedLimit();
    const speedDetection = section.getSpeedDetection();
    const lidarDistance = section.getLidarDistance();

    const loadYesNoOptions = useCallback(() => okTrafficService.getYesNoOptions(), [okTrafficService]);

    return (
        <FSection binding={binding}>
            <div className="text-center fw-bold mt-3">VIOLATION INFORMATION</div>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={incidentNumber} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.incidentNumber, value)} /></div>
                <FTextField field={offenseLevel} width={170} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.offenseLevel, value)} />
                <YesNoBox field={highFatalitySpeed} load={loadYesNoOptions} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.highFatalitySpeed, value)} />
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <FNumberField field={actualSpeed} width={140} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.actualSpeed, value)} />
                <FNumberField field={speedLimit} width={110} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.speedLimit, value)} />
                <FTextField field={speedDetection} width={140} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.speedDetection, value)} />
                <FTextField field={lidarDistance} width={140} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.lidarDistance, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
