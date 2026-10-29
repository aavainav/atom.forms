// @vitest-environment jsdom
import { act, createElement, Profiler } from "react";
import { describe, expect, it, vi } from "vitest";
import { EventEmitter } from "@common/event-emitter";
import { fake, mount as mountElement } from "@common/testing";

import FDropzone from "../../src/components/dropzone/dropzone";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { IDragAndDropController } from "../../src/controllers/drag-and-drop-controller";
import { IPageBinding } from "../../src/controllers/form-controller";
import { FieldModel, TValueType } from "../../src/models/field";
import { FormMode } from "../../src/models/form";
import { PageModel } from "../../src/models/page";
import { PageDefinition } from "../../src/models/page-definition";
import { IDraggableItem } from "../../src/models/import/draggable-item";
import { Dropzone } from "../../src/models/import/dropzone";
import { IImportablePerson } from "../../src/models/import/importable-person";
import { SectionModel } from "../../src/models/section";
import { SectionDefinition } from "../../src/models/section-definition";
import { withChanges } from "../../src/utils/clone";

const person: IDraggableItem = { id: "person-1", type: "person", data: { firstName: "Dana", lastName: "Reyes" } };
const vehicle: IDraggableItem = { id: "vehicle-1", type: "vehicle", data: { make: "Ford", model: "F-150", year: 2020 } };

interface IZoneOptions {
    /** Whom the zone already holds, if anyone. */
    readonly current?: string;
    readonly isLocked?: boolean;
    readonly mode?: FormMode;
}

/** The section the zone sits on, titled as a section is when its schema names no title. */
const violatorSection = fake<SectionModel>(SectionModel, { definition: fake<SectionDefinition>(SectionDefinition, { title: "Violator Section" }) });

/** A dropzone for people on the real class, which holds whom it is told and answers a drop with one holding what was dropped, so a test can see it. */
class PersonTestDropzone extends Dropzone<IImportablePerson> {
    public readonly dropped?: IImportablePerson;
    public readonly type = "person";
    private readonly current?: string;

    constructor(current?: string) {
        super(fake<PageModel>(PageModel), violatorSection, {});
        this.current = current;
    }

    public describe(): string | undefined {
        return this.dropped ? `${this.dropped.firstName} ${this.dropped.lastName}` : this.current;
    }

    // the zone holds no fields of its own; whom it holds is what it was told
    public getCurrentFields(): Record<string, FieldModel<TValueType> | undefined> {
        return {};
    }

    public getIsOccupied(): boolean {
        return this.current !== undefined;
    }

    public onDrop(data: IImportablePerson): this {
        return withChanges(this, { dropped: data });
    }
}

/** The form under the zone, as a test changes it: its mode, and whether the zone's section is locked. */
interface IPageState {
    isLocked: boolean;
    mode: FormMode;
}

/** A page binding as the zone reads it: the form's mode, whether the section is locked, the page as it stands, and the change that says either moved. */
function pageBinding(state: IPageState, changed: EventEmitter<void>): IPageBinding {
    return {
        get mode() {
            return state.mode;
        },
        onChanged: changed.event,
        pageDefinition: fake<PageDefinition>(PageDefinition),
        pageId: "page-1",
        find: vi.fn(),
        get: vi.fn(),
        getSection: vi.fn(),
        getSectionCollection: vi.fn(),
        isSectionLocked: () => state.isLocked,
        update: vi.fn()
    };
}

function mount(onDrop?: (dropzone: Dropzone) => void | Promise<void>, options: IZoneOptions = {}, title?: string) {
    const controller = new ControllerManager().getController<IDragAndDropController>(IDragAndDropController);
    const state: IPageState = { isLocked: options.isLocked ?? false, mode: options.mode ?? "editable" };
    const changed = new EventEmitter<void>("fake-page:changed");
    let renders = 0;
    const zone = createElement(FDropzone, { binding: pageBinding(state, changed), controller, dropzone: new PersonTestDropzone(options.current), title, onDrop }, createElement("span", undefined, "Violator"));
    const { container, unmount } = mountElement(createElement(Profiler, { id: "zone", onRender: () => { renders += 1; } }, zone));

    /** Changes the form under the zone, as a mode change or a workflow lock does, without its page redrawing it. */
    const change = (next: Partial<IPageState>): void => act(() => {
        Object.assign(state, next);
        changed.emit();
    });

    return { change, controller, element: container.querySelector<HTMLElement>(":scope > *")!, getRenders: () => renders, unmount };
}

/** Drops the item onto the element, letting the drop's awaits settle. */
async function drop(element: HTMLElement, item: unknown = person): Promise<void> {
    const event = dragEvent("drop", { getData: () => JSON.stringify(item) });

    await act(async () => { element.dispatchEvent(event); });
}

/** A drag event as a browser would raise it, carrying a data transfer since jsdom has neither. */
function dragEvent(type: string, dataTransfer?: Partial<DataTransfer>): Event {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, "dataTransfer", { value: dataTransfer });

    return event;
}

describe("FDropzone", () => {
    it("shows what it wraps, with nothing to say while nothing is being dragged", () => {
        const { element } = mount();

        expect(element.textContent).toBe("Violator");
        expect(element.className).toBe("f-dropzone");
    });

    describe("while something is dragged", () => {
        /** The badge on the zone's edge, if it shows one. */
        const badge = (element: HTMLElement): string | undefined => element.querySelector(".f-dropzone__badge")?.textContent ?? undefined;
        const enter = (element: HTMLElement, target: HTMLElement = element): void => act(() => { target.dispatchEvent(dragEvent("dragenter", { types: ["application/f-importable-person"] })); });
        const leave = (element: HTMLElement, target: HTMLElement = element): void => act(() => { target.dispatchEvent(dragEvent("dragleave")); });

        it("marks itself as taking an item of its type, and says nothing more until the item is over it", () => {
            const { controller, element } = mount(vi.fn());

            act(() => controller.dragStart(person));

            expect(element.classList).toContain("f-dropzone--accepts");
            expect(element.classList).not.toContain("f-dropzone--over");
            expect(badge(element)).toBeUndefined();
        });

        it("leaves itself alone for an item of another type, and shows no badge when it is over it", () => {
            const { controller, element } = mount(vi.fn());

            act(() => controller.dragStart(vehicle));
            act(() => { element.dispatchEvent(dragEvent("dragenter", { types: ["application/f-importable-vehicle"] })); });

            expect(element.className).toBe("f-dropzone");
            expect(badge(element)).toBeUndefined();
        });

        it("lights up, and says it can be dropped on, once the item is over it", () => {
            const { controller, element } = mount(vi.fn());

            act(() => controller.dragStart(person));
            enter(element);

            expect(element.classList).toContain("f-dropzone--over");
            expect(badge(element)).toBe("Drop to fill");
        });

        /** Moving between the inputs inside a zone leaves one and enters another, which must not put the zone out. */
        it("stays lit while the item moves between what it holds, and goes out once it leaves the zone", () => {
            const { controller, element } = mount(vi.fn());
            const inner = element.querySelector<HTMLElement>("span")!;

            act(() => controller.dragStart(person));
            enter(element);
            enter(element, inner);
            leave(element);

            expect(element.classList).toContain("f-dropzone--over");

            leave(element, inner);

            expect(element.classList).not.toContain("f-dropzone--over");
            expect(badge(element)).toBeUndefined();
        });

        it.each([["a form that is not editable", { mode: "viewable" as FormMode }], ["a locked section", { isLocked: true }]])("stays unlit on %s, and says it is locked once the item is over it", (_, options) => {
            const { controller, element } = mount(vi.fn(), options);

            act(() => controller.dragStart(person));
            enter(element);

            expect(element.className).toBe("f-dropzone");
            expect(badge(element)).toBe("Locked");
        });

        it.each([["the form stops being editable", { mode: "viewable" as FormMode }], ["its section is locked", { isLocked: true }]])("closes once %s, without its page redrawing it", (_, next) => {
            const { change, controller, element } = mount(vi.fn());

            change(next);
            act(() => controller.dragStart(person));
            enter(element);

            expect(badge(element)).toBe("Locked");
            expect(controller.targets[0].isClosed).toBe(true);
        });

        it("redraws nothing for a change that leaves it open", () => {
            const { change, getRenders } = mount(vi.fn());
            const before = getRenders();

            change({});

            expect(getRenders()).toBe(before);
        });

        it("goes back to nothing to say when the drag ends", () => {
            const { controller, element } = mount(vi.fn());

            act(() => controller.dragStart(person));
            enter(element);
            act(() => controller.dragEnd());

            expect(element.className).toBe("f-dropzone");
            expect(badge(element)).toBeUndefined();
        });

        /** A source removed mid-drag never says the drag ended, so the window's own end of it has to put the zones out. */
        it.each([["drop"], ["pointermove"]])("goes out on the window's %s when the item never says the drag ended", type => {
            const { controller, element } = mount(vi.fn());

            act(() => controller.dragStart(person));
            enter(element);
            act(() => { window.dispatchEvent(new Event(type)); });

            expect(element.className).toBe("f-dropzone");
        });
    });

    describe("dropping", () => {
        it("allows a drop of its type, which a browser refuses unless the drag over is cancelled", () => {
            const { controller, element } = mount(vi.fn());
            const transfer = { dropEffect: "none", types: ["application/f-importable-person"] };
            const event = dragEvent("dragover", transfer as Partial<DataTransfer>);

            act(() => controller.dragStart(person));
            act(() => { element.dispatchEvent(event); });

            expect(event.defaultPrevented).toBe(true);
            expect(transfer.dropEffect).toBe("copy");
        });

        it.each([["an item of another type", vehicle, {}], ["a closed zone", person, { mode: "viewable" as FormMode }]])("refuses %s, with the cursor saying so", (_, item, options) => {
            const { controller, element } = mount(vi.fn(), options);
            const transfer = { dropEffect: "copy", types: [`application/f-importable-${item.type}`] };
            const event = dragEvent("dragover", transfer as Partial<DataTransfer>);

            act(() => controller.dragStart(item));
            act(() => { element.dispatchEvent(event); });

            expect(event.defaultPrevented).toBe(false);
            expect(transfer.dropEffect).toBe("none");
        });

        it("hands over what the dropzone makes of an item of its own type", async () => {
            const onDrop = vi.fn();
            const { element } = mount(onDrop);
            const getData = vi.fn(() => JSON.stringify(person));
            const event = dragEvent("drop", { getData });

            await act(async () => { element.dispatchEvent(event); });

            expect(getData).toHaveBeenCalledWith("application/f-importable-person");
            expect(event.defaultPrevented).toBe(true);
            expect(onDrop).toHaveBeenCalledWith(expect.objectContaining({ dropped: person.data }));
        });

        it("does nothing for a drop that carries no item of its type", async () => {
            const onDrop = vi.fn();
            const { element } = mount(onDrop);

            await act(async () => { element.dispatchEvent(dragEvent("drop", { getData: () => "" })); });

            expect(onDrop).not.toHaveBeenCalled();
        });

        it("does nothing for an item whose data is not what its type promises", async () => {
            const onDrop = vi.fn();
            const { element } = mount(onDrop);

            await drop(element, { ...person, data: { firstName: "D" } });

            expect(onDrop).not.toHaveBeenCalled();
        });

        it("waits for a drop that takes a moment, as one needing a lookup does", async () => {
            let finished = false;
            const { element } = mount(async () => { await Promise.resolve(); finished = true; });

            await drop(element);

            expect(finished).toBe(true);
        });
    });

    describe("when it is closed", () => {
        it.each([["a form that is not editable", { mode: "viewable" as FormMode }], ["a locked section", { isLocked: true }]])("ignores a drop on %s", async (_, options) => {
            const onDrop = vi.fn();

            await drop(mount(onDrop, options).element);

            expect(onDrop).not.toHaveBeenCalled();
        });

        it("ignores a drop with nobody to tell, without throwing", async () => {
            const { controller, element } = mount();
            const confirm = vi.fn(async () => true);
            controller.setConfirmReplace(confirm);

            await expect(drop(element)).resolves.toBeUndefined();
            expect(confirm).not.toHaveBeenCalled();
        });
    });

    describe("onto a record already there", () => {
        it("drops onto an empty zone without asking", async () => {
            const onDrop = vi.fn();
            const { controller, element } = mount(onDrop);
            const confirm = vi.fn(async () => true);
            controller.setConfirmReplace(confirm);

            await drop(element);

            expect(confirm).not.toHaveBeenCalled();
            expect(onDrop).toHaveBeenCalledTimes(1);
        });

        it("asks first, naming whom it would replace and with whom, and replaces once told to", async () => {
            const onDrop = vi.fn();
            const { controller, element } = mount(onDrop, { current: "James Whitfield" });
            const confirm = vi.fn(async () => true);
            controller.setConfirmReplace(confirm);

            await drop(element);

            expect(confirm).toHaveBeenCalledWith({ current: "James Whitfield", next: "Dana Reyes", type: "person" });
            expect(onDrop).toHaveBeenCalledTimes(1);
        });

        it("leaves the record, and starts nothing, when told not to replace it", async () => {
            const onDrop = vi.fn();
            const { controller, element } = mount(onDrop, { current: "James Whitfield" });
            controller.setConfirmReplace(async () => false);

            await drop(element);

            expect(onDrop).not.toHaveBeenCalled();
        });

        it("replaces without asking when the host sets no policy", async () => {
            const onDrop = vi.fn();

            await drop(mount(onDrop, { current: "James Whitfield" }).element);

            expect(onDrop).toHaveBeenCalledTimes(1);
        });
    });

    it("stops listening to the controller when it is removed", () => {
        const { controller, unmount } = mount();

        unmount();

        expect(() => act(() => controller.dragStart(person))).not.toThrow();
    });

    describe("offered to be filled by a button", () => {
        it("registers itself while it is mounted, with its section's title, its page and the type it takes", () => {
            const { controller, unmount } = mount(vi.fn());

            expect(controller.targets).toEqual([expect.objectContaining({ isClosed: false, pageId: "page-1", title: "Violator Section", type: "person" })]);

            unmount();
            expect(controller.targets).toEqual([]);
        });

        it("goes by the title it is given in place of its section's", () => {
            expect(mount(vi.fn(), {}, "Violator").controller.targets[0].title).toBe("Violator");
        });

        it("says when it is closed", () => {
            expect(mount(vi.fn(), { isLocked: true }).controller.targets[0].isClosed).toBe(true);
        });

        it("fills as a drop does, asking first when it already holds a record", async () => {
            const onDrop = vi.fn();
            const { controller } = mount(onDrop, { current: "James Whitfield" });
            const confirm = vi.fn(async () => true);
            controller.setConfirmReplace(confirm);

            await act(async () => { await controller.targets[0].fill(person); });

            expect(confirm).toHaveBeenCalledWith({ current: "James Whitfield", next: "Dana Reyes", type: "person" });
            expect(onDrop).toHaveBeenCalledWith(expect.objectContaining({ dropped: person.data }));
        });

        it.each([["an item of another type", vehicle, {}], ["a closed zone", person, { isLocked: true }]])("does nothing for %s", async (_, item, options) => {
            const onDrop = vi.fn();
            const { controller } = mount(onDrop, options);

            await act(async () => { await controller.targets[0].fill(item); });

            expect(onDrop).not.toHaveBeenCalled();
        });
    });
});
