import React, { useMemo } from "react";
import { useSearchParams } from "react-router";
import { IDragAndDropController, ControllerManager, ControllerManagerContext, FApplyButton, FAsyncLoader, FDraggableItem, IDraggableItem, IImportablePerson, IImportableVehicle, IImportableViolation } from "@forms/core";
import { IInitialForm, IReportViewerService, ReportViewerWorkbench } from "@forms/report-viewer";

import { setup } from "../../report-viewer-setup";
import { dropzoneDemoItems } from "./dropzone-demo-data";
import { createExampleDataManager } from "../../example-data";

/** The catalog form the items are put onto: its violator and owner both take a person, so applying one offers a choice. */
const catalogIdentity = { name: "S438 Citation", version: "1.0" };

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

/** Demonstrates dropping mock records onto the S438's dropzones, by drag or apply button; the page owns the controllers to share them. */
export default function DropzoneDemoPage(): React.JSX.Element {
    const reportViewerService = setup.get<IReportViewerService>(IReportViewerService);
    const [searchParams, setSearchParams] = useSearchParams();

    // the draggable items are rendered outside the form, so the page owns the controllers, provides them to its apply buttons, and hands the same set to the form
    const controllers = useMemo(() => new ControllerManager(), []);
    const dragAndDropController = controllers.getController<IDragAndDropController>(IDragAndDropController);

    const dataManager = useMemo(() => createExampleDataManager(catalogIdentity, searchParams, setSearchParams), [searchParams]);

    return (
        <ControllerManagerContext.Provider value={controllers}>
            <div className="d-flex" style={{ gap: "1rem" }}>
                <div style={{ width: 220, flexShrink: 0 }}>
                    <h6>Drag onto the form, or apply</h6>
                    {dropzoneDemoItems.map((item) => (
                        <FDraggableItem key={item.id} controller={dragAndDropController} itemData={item}>
                            <div className="card mb-2 p-2" style={{ cursor: "grab" }}>
                                <div className="mb-1">{describeItem(item)}</div>
                                <FApplyButton item={item} />
                            </div>
                        </FDraggableItem>
                    ))}
                </div>
                <div className="flex-grow-1">
                    <FAsyncLoader<IInitialForm> op={() => reportViewerService.loadForm(catalogIdentity, dataManager)}>
                        {(initialForm) => (
                            <ReportViewerWorkbench
                                setup={setup}
                                controllers={controllers}
                                initialForm={initialForm}
                                dataManager={dataManager}
                                mode="editable"
                                role="author"
                                showOptions
                            />
                        )}
                    </FAsyncLoader>
                </div>
            </div>
        </ControllerManagerContext.Provider>
    );
}
