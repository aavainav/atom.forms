import React from "react";
import { useController, IDragAndDropController, IDraggableItem, IImportablePerson, IImportableVehicle, IImportableViolation, FApplyButton, FDraggableItem, FOffCanvas } from "@forms/core";

import { dropzoneDemoItems } from "./dropzone-demo-data";

interface IRecordsContentsProps {
    /** Closes the panel the contents are in. */
    readonly onClose: () => void;
}

/** A record in words: a person's name and state, a violation's description, a vehicle's year, make and model. */
function describeItem(item: IDraggableItem<IImportablePerson | IImportableVehicle | IImportableViolation>): string {
    if (item.type === "person") {
        const person = item.data as IImportablePerson;
        return `${person.firstName} ${person.lastName}${person.state ? `, ${person.state}` : ""}`;
    }

    if (item.type === "violation") {
        return (item.data as IImportableViolation).description;
    }

    const vehicle = item.data as IImportableVehicle;
    return `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
}

/** The sandbox's mock records, to drag onto the form or apply to the page showing. */
export const RecordsContents = ({ onClose }: IRecordsContentsProps): React.JSX.Element => {
    const dragAndDrop = useController<IDragAndDropController>(IDragAndDropController);

    return (
        <>
            <FOffCanvas.Header borderVisibility="visible" onClose={onClose}><h5>Records</h5></FOffCanvas.Header>
            <FOffCanvas.Body>
                <p className="small text-muted">Drag a record onto the form, or apply it to the page showing.</p>
                {dropzoneDemoItems.map(item => (
                    <FDraggableItem key={item.id} controller={dragAndDrop} itemData={item}>
                        <div className="card mb-2 p-2" style={{ cursor: "grab" }}>
                            <div className="mb-1">{describeItem(item)}</div>
                            <FApplyButton item={item} />
                        </div>
                    </FDraggableItem>
                ))}
            </FOffCanvas.Body>
        </>
    );
};
