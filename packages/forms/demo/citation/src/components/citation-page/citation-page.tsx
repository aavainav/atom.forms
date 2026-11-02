import React from "react";
import { useService } from "@common/react";
import { useControllerManager, IDragAndDropController, IPageBinding, FDropzone } from "@forms/core";

import { CitationPageModel } from "../../models/citation-page/citation-page";
import { CitationChargeDropzone } from "../../models/citation-page/dropzones/citation-charge-dropzone";
import { CitationVehicleDropzone } from "../../models/citation-page/dropzones/citation-vehicle-dropzone";
import { CitationViolatorDropzone } from "../../models/citation-page/dropzones/citation-violator-dropzone";
import { IDemoCitationService } from "../../services";

import { ChargeSection } from "./charge-section";
import { CitationHeader } from "./citation-header";
import { OfficerSection } from "./officer-section";
import { VehicleSection } from "./vehicle-section";
import { ViolatorSection } from "./violator-section";

interface ICitationPageProps {
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<CitationPageModel>;
}

/** One citation page, a page per violation; a person, a vehicle or a violation can be dropped onto its section. */
export default function CitationPage({ binding }: ICitationPageProps): React.JSX.Element {
    const controllers = useControllerManager();

    const dragAndDropController = controllers.getController<IDragAndDropController>(IDragAndDropController);
    const service = useService<IDemoCitationService>(IDemoCitationService);
    const page = binding.get();

    return (
        <>
            <CitationHeader binding={binding.getSection(page.chargeSection)} />
            <FDropzone
                binding={binding}
                controller={dragAndDropController}
                dropzone={page.getDropzone(CitationViolatorDropzone)}
                // resolved before applying, since the state becomes a code through a list that has to load
                onDrop={(dropzone) => service.resolvePersonDropzone(dropzone)
                    .then((resolved) => binding.update({ update: (current) => service.applyViolatorDropzone(current, resolved), reason: { kind: "dropped", type: dropzone.type } }))}
            >
                <ViolatorSection binding={binding.getSection(page.violatorSection)} />
            </FDropzone>
            <FDropzone
                binding={binding}
                controller={dragAndDropController}
                dropzone={page.getDropzone(CitationVehicleDropzone)}
                // resolved before applying, since the names become codes through lists that have to load
                onDrop={(dropzone) => service.resolveVehicleDropzone(dropzone)
                    .then((resolved) => binding.update({ update: (current) => service.applyVehicleDropzone(current, resolved), reason: { kind: "dropped", type: dropzone.type } }))}
            >
                <VehicleSection binding={binding.getSection(page.vehicleSection)} />
            </FDropzone>
            <FDropzone
                binding={binding}
                controller={dragAndDropController}
                dropzone={page.getDropzone(CitationChargeDropzone)}
                onDrop={(dropzone) => binding.update({ update: (current) => service.applyChargeDropzone(current, dropzone), reason: { kind: "dropped", type: dropzone.type } })}
            >
                <ChargeSection binding={binding.getSection(page.chargeSection)} />
            </FDropzone>
            <OfficerSection binding={binding.getSection(page.officerSection)} />
        </>
    );
}
