import React from "react";
import { useService } from "@common/react";
import { useControllerManager, IDragAndDropController, IPageBinding, FDropzone } from "@forms/core";

import { WarningPersonDropzone } from "../../models/warning-page/dropzones/warning-person-dropzone";
import { WarningVehicleDropzone } from "../../models/warning-page/dropzones/warning-vehicle-dropzone";
import { WarningPageModel } from "../../models/warning-page/warning-page";
import { IDemoWarningService } from "../../services";

import { HeaderSection } from "./header-section";
import { OfficerSection } from "./officer-section";
import { PersonSection } from "./person-section";
import { ReasonSection } from "./reason-section";
import { StopSection } from "./stop-section";
import { VehicleSection } from "./vehicle-section";

interface IWarningPageProps {
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<WarningPageModel>;
}

/** The warning's one page; a person or a vehicle can be dropped onto its section. */
export default function WarningPage({ binding }: IWarningPageProps): React.JSX.Element {
    const controllers = useControllerManager();

    const dragAndDropController = controllers.getController<IDragAndDropController>(IDragAndDropController);
    const service = useService<IDemoWarningService>(IDemoWarningService);
    const page = binding.get();

    return (
        <>
            <HeaderSection binding={binding.getSection(page.headerSection)} />
            <FDropzone
                binding={binding}
                controller={dragAndDropController}
                dropzone={page.getDropzone(WarningPersonDropzone)}
                // resolved before applying, since the state becomes a code through a list that has to load
                onDrop={(dropzone) => service.resolvePersonDropzone(dropzone)
                    .then((resolved) => binding.update({ update: (current) => service.applyPersonDropzone(current, resolved), reason: { kind: "dropped", type: dropzone.type } }))}
            >
                <PersonSection binding={binding.getSection(page.personSection)} />
            </FDropzone>
            <FDropzone
                binding={binding}
                controller={dragAndDropController}
                dropzone={page.getDropzone(WarningVehicleDropzone)}
                // resolved before applying, since the names become codes through lists that have to load
                onDrop={(dropzone) => service.resolveVehicleDropzone(dropzone)
                    .then((resolved) => binding.update({ update: (current) => service.applyVehicleDropzone(current, resolved), reason: { kind: "dropped", type: dropzone.type } }))}
            >
                <VehicleSection binding={binding.getSection(page.vehicleSection)} />
            </FDropzone>
            <StopSection binding={binding.getSection(page.stopSection)} />
            <ReasonSection binding={binding.getSection(page.reasonSection)} />
            <OfficerSection binding={binding.getSection(page.officerSection)} />
        </>
    );
}
