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
                        format="valueOnly"
                        field={section.getInitialPointOfContact()}
                        label={section.getInitialPointOfContact().label}
                        load={load}
                        width={180}
                        borderEdges={["top", "right"]}
                        onChange={(value) => binding.setValue(section.initialPointOfContact, value)}
                    />
                    <FGrid type="fluid" gutters={false}>
                        <FGrid.Row>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">00</span> NON-COLLISION</FLabel>
                                <FLabel><span className="fw-bold">01</span> CLOCK POSITION 1</FLabel>
                                <FLabel><span className="fw-bold">02</span> CLOCK POSITION 2</FLabel>
                                <FLabel><span className="fw-bold">03</span> CLOCK POSITION 3</FLabel>
                                <FLabel><span className="fw-bold">04</span> CLOCK POSITION 4</FLabel>
                                <FLabel><span className="fw-bold">05</span> CLOCK POSITION 5</FLabel>
                                <FLabel><span className="fw-bold">06</span> CLOCK POSITION 6</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">07</span> CLOCK POSITION 7</FLabel>
                                <FLabel><span className="fw-bold">08</span> CLOCK POSITION 8</FLabel>
                                <FLabel><span className="fw-bold">09</span> CLOCK POSITION 9</FLabel>
                                <FLabel><span className="fw-bold">10</span> CLOCK POSITION 10</FLabel>
                                <FLabel><span className="fw-bold">11</span> CLOCK POSITION 11</FLabel>
                                <FLabel><span className="fw-bold">12</span> CLOCK POSITION 12</FLabel>
                                <FLabel><span className="fw-bold">13</span> TOP</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">14</span> UNDERCARRIAGE</FLabel>
                                <FLabel><span className="fw-bold">15</span> CARGO LOSS OBJECT/PERSON SET IN MOTION</FLabel>
                                <FLabel><span className="fw-bold">16</span> VEHICLE NOT AT SCENE</FLabel>
                                <FLabel><span className="fw-bold">17</span> VEHICLE PENETRATED</FLabel>
                                <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
                            </FGrid.Column>
                        </FGrid.Row>
                    </FGrid>
                </FFormStackPanel>
                <FLabel fontSize="6" textAlignment="center">All Other Areas of Damage</FLabel>
                <FFormStackPanel height={44} direction="horizontal">
                    {areas.map((definition, index) => (
                        <FSelectField
                            format="valueOnly"
                            key={index}
                            field={section.get<OptionFieldModel>(definition)}
                            label={String(index + 1)}
                            load={load}
                            width={60}
                            borderEdges={["top", "left"]}
                            onChange={(value) => binding.setValue(definition, value)}
                        />
                    ))}
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
