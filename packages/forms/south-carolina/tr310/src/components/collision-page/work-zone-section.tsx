import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { WorkZoneSectionModel } from "../../models/collision-page/work-zone-section";
import { ITR310Service } from "../../services";

interface IWorkZoneSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<WorkZoneSectionModel>;
}

/** The code the report uses for a yes answer on its yes/no/unknown boxes. */
const yes = "1";

/** The work zone section of the TR-310. Detail boxes stay shut until the collision is recorded as work-zone related, so one that happened nowhere near a work zone never offers boxes it has no answer for; the rules ask for them on the same condition. */
export const WorkZoneSection = memo(function WorkZoneSection({ binding }: IWorkZoneSectionProps): React.JSX.Element {
    const section = useSection<WorkZoneSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const related = section.getRelated();
    const isNotWorkZoneRelated = related.getValue().value !== yes;

    const loadYesNoUnknownOptions = useCallback(() => tr310Service.getYesNoUnknownOptions(), [tr310Service]);
    const loadCrashLocationOptions = useCallback(() => tr310Service.getWorkZoneCrashLocationOptions(), [tr310Service]);
    const loadTypeOptions = useCallback(() => tr310Service.getWorkZoneTypeOptions(), [tr310Service]);
    const loadPresenceOptions = useCallback(() => tr310Service.getWorkZonePresenceOptions(), [tr310Service]);

    return (
        <FSection>
            <FFormStackPanel direction="horizontal">
                <FBorder borderEdges={["top", "left"]} width={175}>
                    <FLabel textAlignment="center"><span className="fw-bold">Work Zone Related</span></FLabel>
                    <FFormStackPanel direction="horizontal" height={125}>
                        <FSelectField
                            field={related}
                            format="valueOnly"
                            height={44}
                            load={loadYesNoUnknownOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.related, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> Yes</FLabel>
                                    <FLabel><span className="fw-bold">2</span> No</FLabel>
                                    <FLabel><span className="fw-bold">9</span> Unknown</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left"]} width={200}>
                    <FLabel textAlignment="center"><span className="fw-bold">Crash in Work Zone</span></FLabel>
                    <FFormStackPanel direction="horizontal" height={125}>
                        <FSelectField
                            field={section.getCrashLocation()}
                            disabled={isNotWorkZoneRelated}
                            format="valueOnly"
                            height={44}
                            load={loadCrashLocationOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.crashLocation, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> Before 1st Sign</FLabel>
                                    <FLabel><span className="fw-bold">2</span> Advanced Warning Area</FLabel>
                                    <FLabel><span className="fw-bold">3</span> Transition Area</FLabel>
                                    <FLabel><span className="fw-bold">4</span> Activity Area</FLabel>
                                    <FLabel><span className="fw-bold">5</span> Termination Area</FLabel>
                                    <FLabel><span className="fw-bold">7</span> Not Applicable</FLabel>
                                    <FLabel><span className="fw-bold">9</span> Unknown</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left"]} width={225}>
                    <FLabel textAlignment="center"><span className="fw-bold">Type of Work Zone</span></FLabel>
                    <FFormStackPanel direction="horizontal" height={125}>
                        <FSelectField
                            field={section.getType()}
                            disabled={isNotWorkZoneRelated}
                            format="valueOnly"
                            height={44}
                            load={loadTypeOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.type, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> Shoulder/Median Work</FLabel>
                                    <FLabel><span className="fw-bold">2</span> Lane Shift</FLabel>
                                    <FLabel><span className="fw-bold">3</span> Lane Closure</FLabel>
                                    <FLabel><span className="fw-bold">4</span> Intermittent/Moving Work</FLabel>
                                    <FLabel><span className="fw-bold">5</span> Crossover</FLabel>
                                    <FLabel><span className="fw-bold">7</span> Not Applicable</FLabel>
                                    <FLabel><span className="fw-bold">8</span> Other</FLabel>
                                    <FLabel><span className="fw-bold">9</span> Non Highway Work</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left"]} width={165}>
                    <FLabel textAlignment="center"><span className="fw-bold">Worker Present</span></FLabel>
                    <FFormStackPanel direction="horizontal" height={125}>
                        <FSelectField
                            field={section.getWorkerPresent()}
                            disabled={isNotWorkZoneRelated}
                            format="valueOnly"
                            height={44}
                            load={loadPresenceOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.workerPresent, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> Yes</FLabel>
                                    <FLabel><span className="fw-bold">2</span> No</FLabel>
                                    <FLabel><span className="fw-bold">7</span> Not Applicable</FLabel>
                                    <FLabel><span className="fw-bold">9</span> Unknown</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]} width={207}>
                    <FLabel textAlignment="center"><span className="fw-bold">Law Enforcement in Work Zone</span></FLabel>
                    <FFormStackPanel direction="horizontal" height={125}>
                        <FSelectField
                            field={section.getLawEnforcement()}
                            disabled={isNotWorkZoneRelated}
                            format="valueOnly"
                            height={44}
                            load={loadPresenceOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.lawEnforcement, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> Yes</FLabel>
                                    <FLabel><span className="fw-bold">2</span> No</FLabel>
                                    <FLabel><span className="fw-bold">7</span> Not Applicable</FLabel>
                                    <FLabel><span className="fw-bold">9</span> Unknown</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
        </FSection>
    );
});
