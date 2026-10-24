import React from "react";
import { useService } from "@common/react";
import { IControllerManager, IDragAndDropController, IPageBinding, FDropzone } from "@forms/core";

import { UnitHeaderSection } from "../../../../components/unit-page/unit-header-section";
import { UnitPageVehicleDropzone } from "../../../../models/unit-page/dropzones/unit-page-vehicle-dropzone";
import { UnitPageModel } from "../../../../models/unit-page/unit-page";
import { IDemoCrashService } from "../../../../services";
import { DemoCrashFormModel } from "../../models/demo-crash-form";
import { VehicleSection } from "./vehicle-section";

interface IUnitPageProps {
    /** The controllers belonging to the form this page is part of. */
    readonly controllers: IControllerManager;
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<UnitPageModel>;
}

/** One unit page on Rev. 10/2026: the base's, drawing the edition's own vehicle. */
export default function UnitPage({ controllers, binding }: IUnitPageProps): React.JSX.Element {
    const service = useService<IDemoCrashService>(IDemoCrashService);
    const page = binding.get();
    // the edition's vehicle section, typed as the edition holds it; definitions never change, so it is read as it stands
    const vehicleSection = controllers.getFormController<DemoCrashFormModel>().form.vehicleSection;

    return (
        <>
            <UnitHeaderSection binding={binding.getSection(page.unitHeaderSection)} />
            <FDropzone
                binding={binding}
                controller={controllers.getController(IDragAndDropController)}
                dropzone={page.getDropzone(UnitPageVehicleDropzone)}
                // resolved before applying, since the names become codes through lists that have to load
                onDrop={(dropzone) => service.resolveVehicleDropzone(dropzone)
                    .then((resolved) => binding.update({ update: (current) => service.applyVehicleDropzone(current, resolved), reason: { kind: "dropped", type: dropzone.type } }))}
            >
                <VehicleSection binding={binding.getSection(vehicleSection)} />
            </FDropzone>
        </>
    );
}
