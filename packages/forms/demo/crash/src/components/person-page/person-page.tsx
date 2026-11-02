import React from "react";
import { useService } from "@common/react";
import { useControllerManager, IDragAndDropController, IPageBinding, FDropzone } from "@forms/core";

import { PersonPagePersonDropzone } from "../../models/person-page/dropzones/person-page-person-dropzone";
import { PersonPageModel } from "../../models/person-page/person-page";
import { IDemoCrashService } from "../../services";
import { PassengersSection } from "./passengers-section";
import { PersonHeaderSection } from "./person-header-section";
import { PersonSection } from "./person-section";

interface IPersonPageProps {
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<PersonPageModel>;
}

/** One person page: the person, who can be dropped from a lookup, and the passengers riding with them. */
export default function PersonPage({ binding }: IPersonPageProps): React.JSX.Element {
    const controllers = useControllerManager();

    const service = useService<IDemoCrashService>(IDemoCrashService);
    const page = binding.get();

    return (
        <>
            <PersonHeaderSection binding={binding.getSection(page.personHeaderSection)} />
            <FDropzone
                binding={binding}
                controller={controllers.getController<IDragAndDropController>(IDragAndDropController)}
                dropzone={page.getDropzone(PersonPagePersonDropzone)}
                // resolved before applying, since the state becomes a code through a list that has to load
                onDrop={(dropzone) => service.resolvePersonDropzone(dropzone)
                    .then((resolved) => binding.update({ update: (current) => service.applyPersonDropzone(current, resolved), reason: { kind: "dropped", type: dropzone.type } }))}
            >
                <PersonSection binding={binding.getSection(page.personSection)} />
            </FDropzone>
            <PassengersSection binding={binding.getSectionCollection(page.passengersSection)} />
        </>
    );
}
