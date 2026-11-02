import React from "react";
import { useService } from "@common/react";
import { useControllerManager, IDragAndDropController, IPageBinding, FDropzone } from "@forms/core";

import { PersonPageModel } from "../../models/person-page/person-page";
import { PersonPagePersonDropzone } from "../../models/person-page/dropzones/person-page-person-dropzone";
import { ITR310Service } from "../../services";

import { PersonHeaderSection } from "./person-header-section";
import { PersonSection } from "./person-section";
import { DriverLicenseSection } from "./driver-license-section";
import { DriverActionsSection } from "./driver-actions-section";
import { OccupantSection } from "./occupant-section";
import { NonMotoristSection } from "./non-motorist-section";
import { InjurySection } from "./injury-section";
import { SafetyEquipmentSection } from "./safety-equipment-section";
import { AlcoholDrugsSection } from "./alcohol-drugs-section";
import { PassengersSection } from "./passengers-section";
import { PersonOfficerSection } from "./person-officer-section";

interface IPersonPageProps {
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<PersonPageModel>;
}

/** Defines one person page of the TR-310, recording a driver or a non-motorist and the passengers riding with them. */
export default function PersonPage({ binding }: IPersonPageProps): React.JSX.Element {
    const controllers = useControllerManager();
    const dragAndDropController = controllers.getController<IDragAndDropController>(IDragAndDropController);

    const tr310Service = useService<ITR310Service>(ITR310Service);
    const page = binding.get();

    return (
        <>
            <PersonHeaderSection binding={binding.getSection(page.personHeaderSection)} />
            <FDropzone
                binding={binding}
                controller={dragAndDropController}
                dropzone={page.getDropzone(PersonPagePersonDropzone)}
                // resolved before applying, since the state becomes a code through a list that has to load
                onDrop={(dropzone) => tr310Service.resolvePersonDropzone(dropzone)
                    .then((resolved) => binding.update({ update: (current) => tr310Service.applyPersonDropzone(current, resolved), reason: { kind: "dropped", type: dropzone.type } }))}
            >
                <PersonSection binding={binding.getSection(page.personSection)} />
            </FDropzone>
            <DriverLicenseSection binding={binding.getSection(page.driverLicenseSection)} />
            <DriverActionsSection binding={binding.getSection(page.driverActionsSection)} />
            <OccupantSection binding={binding.getSection(page.occupantSection)} />
            <NonMotoristSection binding={binding.getSection(page.nonMotoristSection)} />
            <InjurySection binding={binding.getSection(page.injurySection)} />
            <SafetyEquipmentSection binding={binding.getSection(page.safetyEquipmentSection)} />
            <AlcoholDrugsSection binding={binding.getSection(page.alcoholDrugsSection)} />
            <PassengersSection binding={binding.getSectionCollection(page.passengersSection)} />
            <PersonOfficerSection binding={binding.getSection(page.personOfficerSection)} />
        </>
    );
}
