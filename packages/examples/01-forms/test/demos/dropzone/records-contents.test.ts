import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IDragAndDropController, IDraggableItem, IDropTarget, INavigationController, ControllerManager, ControllerManagerContext } from "@forms/core";

import { dropzoneDemoItems } from "../../../src/demos/dropzone/dropzone-demo-data";
import { RecordsContents } from "../../../src/demos/dropzone/records-contents";

/** Mounts the panel over controllers showing page-1, with the given dropzones registered, closing through a spy. */
function mount(targets: ReadonlyArray<IDropTarget> = []) {
    const controllers = new ControllerManager();
    controllers.getController<INavigationController>(INavigationController).setActivePage("page-1");
    targets.forEach(target => controllers.getController<IDragAndDropController>(IDragAndDropController).registerTarget(target));

    const onClose = vi.fn();
    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(RecordsContents, { onClose })));
    const records = (): Array<HTMLElement> => Array.from(container.querySelectorAll<HTMLElement>("[draggable=true]"));

    return { container, controllers, onClose, records };
}

/** A drag starting as a browser would raise it, carrying a data transfer since jsdom has neither. */
function dragStart(): Event {
    const event = new Event("dragstart", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "dataTransfer", { value: { setData: vi.fn() } });

    return event;
}

describe("RecordsContents", () => {
    it("lists every record in words: a person by name and state, a vehicle by year, make and model, a violation by what it was", () => {
        const { records } = mount();

        expect(records()).toHaveLength(dropzoneDemoItems.length);
        expect(records()[0].textContent).toContain("Maria Santiago, SC");
        expect(records()[3].textContent).toContain("2019 Honda Accord");
        expect(records()[6].textContent).toContain("Speeding, 15 mph over posted limit");
    });

    it("starts a drag of the record on the form's drag-and-drop controller", () => {
        const { controllers, records } = mount();
        const started: Array<IDraggableItem> = [];
        controllers.getController<IDragAndDropController>(IDragAndDropController).onDragStart(item => started.push(item));

        act(() => { records()[0].dispatchEvent(dragStart()); });

        expect(started).toEqual([dropzoneDemoItems[0]]);
    });

    it("applies a record to the one zone on the page showing that takes it", async () => {
        const violator: IDropTarget = { id: "violator", isClosed: false, pageId: "page-1", title: "Violator Section", type: "person", fill: vi.fn(async () => undefined) };
        const { records } = mount([violator]);
        const apply = records()[0].querySelector("button")!;

        expect(apply.textContent).toContain("Fill Violator Section");

        await act(async () => { apply.click(); });

        expect(violator.fill).toHaveBeenCalledWith(dropzoneDemoItems[0]);
    });

    it("closes when asked", () => {
        const { container, onClose } = mount();

        act(() => container.querySelector<HTMLButtonElement>("[aria-label=Close]")!.click());

        expect(onClose).toHaveBeenCalledOnce();
    });
});
