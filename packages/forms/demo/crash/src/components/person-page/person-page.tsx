import React from "react";
import { useService } from "@common/react";
import { IControllerManager, IDragAndDropController, IPageBinding, FDropzone } from "@forms/core";

import { PersonPagePersonDropzone } from "../../models/person-page/dropzones/person-page-person-dropzone";
import { PersonPageModel } from "../../models/person-page/person-page";
import { IDemoCrashService } from "../../services";
import { PassengersSection } from "./passengers-section";
import { PersonHeaderSection } from "./person-header-section";
import { PersonSection } from "./person-section";

interface IPersonPageProps {
    /** The controllers belonging to the form this page is part of. */
    readonly controllers: IControllerManager;
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<PersonPageModel>;
}

/** One person page: the person, who can be dropped from a lookup, and the passengers riding with them. */
export default function PersonPage({ controllers, binding }: IPersonPageProps): React.JSX.Element {
    const service = useService<IDemoCrashService>(IDemoCrashService);
    const page = binding.get();

    return (
        <>
            <PersonHeaderSection binding={binding.getSection(page.personHeaderSection)} />
            <FDropzone
                binding={binding}
                controller={controllers.getController(IDragAndDropController)}
                dropzone={page.getDropzone(PersonPagePersonDropzone)}
                onDrop={(dropzone) => binding.update({ update: (current) => service.applyPersonDropzone(current, dropzone), reason: { kind: "dropped", type: dropzone.type } })}
            >
                <PersonSection binding={binding.getSection(page.personSection)} />
            </FDropzone>
            <PassengersSection binding={binding.getSectionCollection(page.passengersSection)} />
        </>
    );
}
