import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, FieldDefinition, ISectionBinding, OptionFieldModel, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { DamageSectionModel } from "../../models/unit-page/damage-section";
import { ITR310Service } from "../../services";

interface IDamageSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<DamageSectionModel>;
}

/** The location of damaged areas section of the unit page. The initial point of contact and twelve other areas draw on the same list, whose codes 01-12 are the clock positions on the vehicle diagram printed beside these boxes. */
export const DamageSection = memo(function DamageSection({ binding }: IDamageSectionProps): React.JSX.Element {
    const section = useSection<DamageSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const load = useCallback(() => tr310Service.getDamageAreaOptions(), [tr310Service]);

    const areas: ReadonlyArray<FieldDefinition<OptionFieldModel>> = [
        section.areaOne, section.areaTwo, section.areaThree, section.areaFour,
        section.areaFive, section.areaSix, section.areaSeven, section.areaEight,
        section.areaNine, section.areaTen, section.areaEleven, section.areaTwelve
    ];

    return (
        <FSection>
            <FBorder borderEdges={["top", "left", "right"]}>
                <FLabel fontSize="6" textAlignment="center"><span className="fw-bold">LOCATION OF DAMAGED AREAS</span></FLabel>
                <FFormStackPanel direction="horizontal">
                    <FSelectField
                        field={section.getInitialPointOfContact()}
                        borderEdges={["top", "right"]}
                        format="valueOnly"
                        label={section.getInitialPointOfContact().label}
                        load={load}
                        margin={{ end: 8, start: 8 }}
                        width={180}
                        onChange={(value) => binding.setValue(section.initialPointOfContact, value)}
                    />
                    <FGrid type="fluid" gutters={false}>
                        <FGrid.Row>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">00</span> Non-Collision</FLabel>
                                <FLabel><span className="fw-bold">01</span> Clock Position 1</FLabel>
                                <FLabel><span className="fw-bold">02</span> Clock Position 2</FLabel>
                                <FLabel><span className="fw-bold">03</span> Clock Position 3</FLabel>
                                <FLabel><span className="fw-bold">04</span> Clock Position 4</FLabel>
                                <FLabel><span className="fw-bold">05</span> Clock Position 5</FLabel>
                                <FLabel><span className="fw-bold">06</span> Clock Position 6</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">07</span> Clock Position 7</FLabel>
                                <FLabel><span className="fw-bold">08</span> Clock Position 8</FLabel>
                                <FLabel><span className="fw-bold">09</span> Clock Position 9</FLabel>
                                <FLabel><span className="fw-bold">10</span> Clock Position 10</FLabel>
                                <FLabel><span className="fw-bold">11</span> Clock Position 11</FLabel>
                                <FLabel><span className="fw-bold">12</span> Clock Position 12</FLabel>
                                <FLabel><span className="fw-bold">13</span> Top</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">14</span> Undercarriage</FLabel>
                                <FLabel><span className="fw-bold">15</span> Cargo Loss Object/Person Set in Motion</FLabel>
                                <FLabel><span className="fw-bold">16</span> Vehicle Not at Scene</FLabel>
                                <FLabel><span className="fw-bold">17</span> Vehicle Penetrated</FLabel>
                                <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
                            </FGrid.Column>
                        </FGrid.Row>
                    </FGrid>
                </FFormStackPanel>
                <FLabel fontSize="6" textAlignment="center">All Other Areas of Damage</FLabel>
                <FFormStackPanel height={44} direction="horizontal">
                    {areas.map((definition, index) => (
                        <FSelectField
                            key={index}
                            field={section.get<OptionFieldModel>(definition)}
                            borderEdges={["top", "left"]}
                            format="valueOnly"
                            label={String(index + 1)}
                            load={load}
                            width={60}
                            onChange={(value) => binding.setValue(definition, value)}
                        />
                    ))}
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
