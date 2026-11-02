import React from "react";
import { useService } from "@common/react";
import { useControllerManager, IDragAndDropController, IPageBinding, FBorder, FDropzone, FShowIn } from "@forms/core";

import { FrontPageModel } from "../../models/front-page/front-page";
import { FrontPageOwnerDropzone } from "../../models/front-page/dropzones/front-page-owner-dropzone";
import { FrontPageVehicleDropzone } from "../../models/front-page/dropzones/front-page-vehicle-dropzone";
import { FrontPageViolationDropzone } from "../../models/front-page/dropzones/front-page-violation-dropzone";
import { FrontPageViolatorDropzone } from "../../models/front-page/dropzones/front-page-violator-dropzone";
import { IS438CitationService } from "../../services";

import HeaderSection from "./header-section";
import ViolatorSection from "./violator-section";
import ViolationSection from "./violation-section";
import VehicleSection from "./vehicle-section";
import OwnerSection from "./owner-section";
import CourtSection from "./court-section";
import ViolationLocationSection from "./violation-location-section";
import ArrestingOfficerSection from "./arresting-officer-section";
import FooterSection from "./footer-section";

interface IFrontPageProps {
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<FrontPageModel>;
}

/** Defines the front page of the S438 citation form. */
export default function FrontPage({ binding }: IFrontPageProps): React.JSX.Element {
    const controllers = useControllerManager();

    const dragAndDropController = controllers.getController<IDragAndDropController>(IDragAndDropController);
    const s438CitationService = useService<IS438CitationService>(IS438CitationService);
    const frontPage = binding.get();

    return (
        <>
            <HeaderSection section={frontPage.getHeaderSection()} />
            <FDropzone
                binding={binding}
                controller={dragAndDropController}
                dropzone={frontPage.getDropzone(FrontPageViolatorDropzone)}
                // resolved before applying, since the state becomes a code through a list that has to load
                onDrop={(dropzone) => s438CitationService.resolvePersonDropzone(dropzone)
                    .then((resolved) => binding.update({ update: (page) => s438CitationService.applyViolatorDropzone(page, resolved), reason: { kind: "dropped", type: dropzone.type } }))}
            >
                <ViolatorSection binding={binding.getSection(frontPage.violatorSection)} />
            </FDropzone>
            <FDropzone
                binding={binding}
                controller={dragAndDropController}
                dropzone={frontPage.getDropzone(FrontPageViolationDropzone)}
                onDrop={(dropzone) => binding.update({ update: (page) => s438CitationService.applyViolationDropzone(page, dropzone), reason: { kind: "dropped", type: dropzone.type } })}
            >
                <ViolationSection binding={binding.getSection(frontPage.violationSection)} />
            </FDropzone>
            <FDropzone
                binding={binding}
                controller={dragAndDropController}
                dropzone={frontPage.getDropzone(FrontPageVehicleDropzone)}
                // resolved before applying, since the make becomes a code through a list that has to load
                onDrop={(dropzone) => s438CitationService.resolveVehicleDropzone(dropzone)
                    .then((resolved) => binding.update({ update: (page) => s438CitationService.applyVehicleDropzone(page, resolved), reason: { kind: "dropped", type: dropzone.type } }))}
            >
                <VehicleSection binding={binding.getSection(frontPage.vehicleSection)} />
            </FDropzone>
            <FDropzone
                binding={binding}
                controller={dragAndDropController}
                dropzone={frontPage.getDropzone(FrontPageOwnerDropzone)}
                onDrop={(dropzone) => s438CitationService.resolvePersonDropzone(dropzone)
                    .then((resolved) => binding.update({ update: (page) => s438CitationService.applyOwnerDropzone(page, resolved), reason: { kind: "dropped", type: dropzone.type } }))}
            >
                <OwnerSection binding={binding.getSection(frontPage.ownerSection)} />
            </FDropzone>
            <FShowIn layout="paper">
                <FBorder borderEdges={["top", "left", "right"]} textAlignment="center">
                    <small className="fw-bold">YOU ARE SUMMONED TO APPEAR BEFORE THE TRIAL COURT</small>
                </FBorder>
            </FShowIn>
            <CourtSection binding={binding.getSection(frontPage.courtSection)} />
            <ViolationLocationSection binding={binding.getSection(frontPage.violationLocationSection)} />
            <ArrestingOfficerSection binding={binding.getSection(frontPage.arrestingOfficerSection)} />
            <FooterSection binding={binding.getSection(frontPage.footerSection)} />
        </>
    );
}
