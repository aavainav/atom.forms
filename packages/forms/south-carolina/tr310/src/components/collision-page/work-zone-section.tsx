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
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Work Zone Related</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={related}
                            format="valueOnly"
                            load={loadYesNoUnknownOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.related, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> YES</FLabel>
                                    <FLabel><span className="fw-bold">2</span> NO</FLabel>
                                    <FLabel><span className="fw-bold">9</span> UNKNOWN</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Crash in Work Zone</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            disabled={isNotWorkZoneRelated}
                            field={section.getCrashLocation()}
                            format="valueOnly"
                            load={loadCrashLocationOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.crashLocation, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> BEFORE 1ST SIGN</FLabel>
                                    <FLabel><span className="fw-bold">2</span> ADVANCED WARNING AREA</FLabel>
                                    <FLabel><span className="fw-bold">3</span> TRANSITION AREA</FLabel>
                                    <FLabel><span className="fw-bold">4</span> ACTIVITY AREA</FLabel>
                                    <FLabel><span className="fw-bold">5</span> TERMINATION AREA</FLabel>
                                    <FLabel><span className="fw-bold">7</span> NOT APPLICABLE</FLabel>
                                    <FLabel><span className="fw-bold">9</span> UNKNOWN</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Type of Work Zone</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            disabled={isNotWorkZoneRelated}
                            field={section.getType()}
                            format="valueOnly"
                            load={loadTypeOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.type, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> SHOULDER/MEDIAN WORK</FLabel>
                                    <FLabel><span className="fw-bold">2</span> LANE SHIFT</FLabel>
                                    <FLabel><span className="fw-bold">3</span> LANE CLOSURE</FLabel>
                                    <FLabel><span className="fw-bold">4</span> INTERMITTENT/MOVING WORK</FLabel>
                                    <FLabel><span className="fw-bold">5</span> CROSSOVER</FLabel>
                                    <FLabel><span className="fw-bold">7</span> NOT APPLICABLE</FLabel>
                                    <FLabel><span className="fw-bold">8</span> OTHER</FLabel>
                                    <FLabel><span className="fw-bold">9</span> NON HIGHWAY WORK</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Worker Present</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            disabled={isNotWorkZoneRelated}
                            field={section.getWorkerPresent()}
                            format="valueOnly"
                            load={loadPresenceOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.workerPresent, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> YES</FLabel>
                                    <FLabel><span className="fw-bold">2</span> NO</FLabel>
                                    <FLabel><span className="fw-bold">7</span> NOT APPLICABLE</FLabel>
                                    <FLabel><span className="fw-bold">9</span> UNKNOWN</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Law Enforcement in Work Zone</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            disabled={isNotWorkZoneRelated}
                            field={section.getLawEnforcement()}
                            format="valueOnly"
                            load={loadPresenceOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.lawEnforcement, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> YES</FLabel>
                                    <FLabel><span className="fw-bold">2</span> NO</FLabel>
                                    <FLabel><span className="fw-bold">7</span> NOT APPLICABLE</FLabel>
                                    <FLabel><span className="fw-bold">9</span> UNKNOWN</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
        </FSection>
    );
});
