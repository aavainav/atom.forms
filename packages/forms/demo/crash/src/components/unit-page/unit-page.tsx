import React from "react";
import { useService } from "@common/react";
import { useControllerManager, IDragAndDropController, IPageBinding, FDropzone } from "@forms/core";

import { UnitPageVehicleDropzone } from "../../models/unit-page/dropzones/unit-page-vehicle-dropzone";
import { UnitPageModel } from "../../models/unit-page/unit-page";
import { IDemoCrashService } from "../../services";
import { UnitHeaderSection } from "./unit-header-section";
import { VehicleSection } from "./vehicle-section";
import { ViolationsSection } from "./violations-section";

interface IUnitPageProps {
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<UnitPageModel>;
}

/** One unit page: the vehicle, which can be dropped from a lookup, and the charges against its driver. */
export default function UnitPage({ binding }: IUnitPageProps): React.JSX.Element {
    const controllers = useControllerManager();

    const service = useService<IDemoCrashService>(IDemoCrashService);
    const page = binding.get();

    return (
        <>
            <UnitHeaderSection binding={binding.getSection(page.unitHeaderSection)} />
            <FDropzone
                binding={binding}
                controller={controllers.getController<IDragAndDropController>(IDragAndDropController)}
                dropzone={page.getDropzone(UnitPageVehicleDropzone)}
                // resolved before applying, since the names become codes through lists that have to load
                onDrop={(dropzone) => service.resolveVehicleDropzone(dropzone)
                    .then((resolved) => binding.update({ update: (current) => service.applyVehicleDropzone(current, resolved), reason: { kind: "dropped", type: dropzone.type } }))}
            >
                <VehicleSection binding={binding.getSection(page.vehicleSection)} />
            </FDropzone>
            <ViolationsSection binding={binding.getSectionCollection(page.violationsSection)} />
        </>
    );
}
