import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { ViolationSectionModel } from "../../models/citation-page/violation-section";

interface IViolationSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<ViolationSectionModel>;
}

/** Defines the violation section of the Oklahoma City parking violation form's citation page. */
export const ViolationSection = memo(function ViolationSection({ binding }: IViolationSectionProps): React.JSX.Element {
    const section = useSection<ViolationSectionModel>(binding);
    const date = section.getDate();
    const time = section.getTime();
    const location = section.getLocation();
    const code = section.getCode();
    const description = section.getDescription();

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <FTextField field={date} type="date" width={160} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.date, value)} />
                <FTextField field={time} width={130} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.time, value)} />
                <div className="w-100">
                    <FTextField field={location} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.location, value)} />
                </div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <FTextField field={code} width={130} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.code, value)} />
                <div className="w-100">
                    <FTextField field={description} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.description, value)} />
                </div>
            </FFormStackPanel>
        </FSection>
    );
});
