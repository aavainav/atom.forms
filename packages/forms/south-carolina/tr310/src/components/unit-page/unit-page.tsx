import React from "react";
import { useService } from "@common/react";
import { useControllerManager, IDragAndDropController, IPageBinding, FDropzone, FFormStackPanel } from "@forms/core";

import { UnitPageModel } from "../../models/unit-page/unit-page";
import { UnitPageOwnerDropzone } from "../../models/unit-page/dropzones/unit-page-owner-dropzone";
import { UnitPageVehicleDropzone } from "../../models/unit-page/dropzones/unit-page-vehicle-dropzone";
import { ITR310Service } from "../../services";

import { UnitHeaderSection } from "./unit-header-section";
import { VehicleSection } from "./vehicle-section";
import { ExtentOfDamageSection } from "./extent-of-damage-section";
import { InsuranceSection } from "./insurance-section";
import { OwnerSection } from "./owner-section";
import { TravelSection } from "./travel-section";
import { DamageSection } from "./damage-section";
import { UnitTypeSection } from "./unit-type-section";
import { EventsSection } from "./events-section";
import { RoadwaySection } from "./roadway-section";
import { ViolationsSection } from "./violations-section";
import { UnitOfficerSection } from "./unit-officer-section";

interface IUnitPageProps {
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<UnitPageModel>;
}

/** Defines one unit page of the TR-310, recording a vehicle involved in the collision and its owner. */
export default function UnitPage({ binding }: IUnitPageProps): React.JSX.Element {
    const controllers = useControllerManager();

    const dragAndDropController = controllers.getController<IDragAndDropController>(IDragAndDropController);

    const tr310Service = useService<ITR310Service>(ITR310Service);
    const page = binding.get();

    return (
        <>
            <UnitHeaderSection binding={binding.getSection(page.unitHeaderSection)} />
            <FDropzone
                binding={binding}
                controller={dragAndDropController}
                dropzone={page.getDropzone(UnitPageVehicleDropzone)}
                // resolved before applying, since the names become codes through lists that have to load
                onDrop={(dropzone) => {
                    return tr310Service.resolveVehicleDropzone(dropzone)
                        .then((resolved) => binding.update({ update: (current) => tr310Service.applyVehicleDropzone(current, resolved), reason: { kind: "dropped", type: dropzone.type } }));
                }}
            >
                <FFormStackPanel direction="horizontal">
                    <VehicleSection binding={binding.getSection(page.vehicleSection)} />
                    <ExtentOfDamageSection binding={binding.getSection(page.vehicleSection)} />
                </FFormStackPanel>
            </FDropzone>
            <InsuranceSection binding={binding.getSection(page.insuranceSection)} />
            <FDropzone
                binding={binding}
                controller={dragAndDropController}
                dropzone={page.getDropzone(UnitPageOwnerDropzone)}
                // resolved before applying, since the state becomes a code through a list that has to load
                onDrop={(dropzone) => tr310Service.resolvePersonDropzone(dropzone)
                    .then((resolved) => binding.update({ update: (current) => tr310Service.applyOwnerDropzone(current, resolved), reason: { kind: "dropped", type: dropzone.type } }))}
            >
                <OwnerSection binding={binding.getSection(page.ownerSection)} />
            </FDropzone>
            <TravelSection binding={binding.getSection(page.travelSection)} />
            <DamageSection binding={binding.getSection(page.damageSection)} />
            <UnitTypeSection binding={binding.getSection(page.unitTypeSection)} />
            <EventsSection binding={binding.getSection(page.eventsSection)} />
            <RoadwaySection binding={binding.getSection(page.roadwaySection)} />
            <ViolationsSection binding={binding.getSection(page.violationsSection)} />
            <UnitOfficerSection binding={binding.getSection(page.unitOfficerSection)} />
        </>
    );
}
