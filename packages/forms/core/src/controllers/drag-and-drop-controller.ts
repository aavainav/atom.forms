import { EventEmitter, IEvent } from "@common/event-emitter";

import { createController, IController, Controller } from "./controller";
import { RegisterController } from "./controller-registry";

import { DraggableItemType, IDraggableItem } from "../models/import/draggable-item";

/** The record a drop would replace, and the one it brings, each named for the officer when the fields say enough. */
export interface IReplaceRecord {
    /** The record the zone holds now, by name, or undefined when its fields don't say enough to name it. */
    readonly current?: string;
    /** The record the drop brings, by name, or undefined when its fields don't say enough to name it. */
    readonly next?: string;
    /** The kind of record being replaced. */
    readonly type: DraggableItemType;
}

/** A dropzone on the form, as something outside it can fill it: what it takes, where it is, and how to fill it. */
export interface IDropTarget {
    /** Identifies the zone; registering again under it replaces the one there. */
    readonly id: string;
    /** Whether it would refuse a drop now: the form isn't editable, or its section is locked. */
    readonly isClosed: boolean;
    /** The page it is on, so only the page showing is offered. */
    readonly pageId: string;
    /** What it is called where it is offered. */
    readonly title: string;
    /** The kind of item it takes. */
    readonly type: DraggableItemType;

    /** Fills it with the item exactly as a drop would, asking first when it already holds a record. */
    fill(item: IDraggableItem): Promise<void>;
}

/** Asked before a drop replaces a record the zone already holds; resolve false to leave it. */
export type ConfirmDropReplace = (replacing: IReplaceRecord) => Promise<boolean>;

/** Defines a controller that relays drag-and-drop signals between draggable items and the dropzones they can be dropped onto. */
export interface IDragAndDropController extends IController {
    /** An event that is raised when an item starts being dragged. */
    readonly onDragStart: IEvent<IDraggableItem>;
    /** An event that is raised when a drag ends, whether or not the item was dropped. */
    readonly onDragEnd: IEvent<void>;
    /** The dropzones mounted on the form, in the order they were registered. */
    readonly targets: ReadonlyArray<IDropTarget>;

    /** Asks the confirm policy whether a drop may replace the record already there; true when no policy is set. */
    confirmReplace(replacing: IReplaceRecord): Promise<boolean>;
    /** Signals that the specified item has started being dragged. */
    dragStart(item: IDraggableItem): void;
    /** Signals that the current drag has ended. */
    dragEnd(): void;
    /** Registers a dropzone, replacing one registered under the same id; answers with what unregisters it. */
    registerTarget(target: IDropTarget): () => void;
    /** Sets the policy asked before a drop replaces a record; when unset, drops replace without asking. */
    setConfirmReplace(confirm: ConfirmDropReplace | undefined): void;
}

/** Names the drag-and-drop controller. */
export const IDragAndDropController = createController<IDragAndDropController>("drag-and-drop");

/** What the drag-and-drop controller holds. */
interface IDragAndDropControllerState {
    /** The policy asked before a drop replaces a record, or undefined to replace without asking. */
    readonly confirm?: ConfirmDropReplace;
    /** The dropzones mounted on the form, a new list on every change. */
    readonly targets: ReadonlyArray<IDropTarget>;
}

/** Relays drag signals, holds the policy asked before a drop replaces a record, and the dropzones mounted on the form; subscribers remove their own listeners. */
@RegisterController(IDragAndDropController)
export class DragAndDropController extends Controller<IDragAndDropControllerState> implements IDragAndDropController {
    protected readonly initialState: IDragAndDropControllerState = { targets: [] };

    private readonly _dragStart = new EventEmitter<IDraggableItem>(`${this.key}:drag-start`);
    private readonly _dragEnd = new EventEmitter<void>(`${this.key}:drag-end`);

    get onDragStart(): IEvent<IDraggableItem> {
        return this._dragStart.event;
    }

    get onDragEnd(): IEvent<void> {
        return this._dragEnd.event;
    }

    get targets(): ReadonlyArray<IDropTarget> {
        return this.current.targets;
    }

    async confirmReplace(replacing: IReplaceRecord): Promise<boolean> {
        return this.current.confirm ? this.current.confirm(replacing) : true;
    }

    // a drag changes no state, so it says so only through its own events
    dragStart(item: IDraggableItem): void {
        this._dragStart.emit(item);
    }

    dragEnd(): void {
        this._dragEnd.emit();
    }

    registerTarget(target: IDropTarget): () => void {
        // a new list on every change, so a hook comparing snapshots sees it change
        this.setState({ targets: [...this.targets.filter(entry => entry.id !== target.id), target] });

        return () => this.setState({ targets: this.targets.filter(entry => entry !== target) });
    }

    /** Holds only the drop targets on screen and the host's confirm. */
    reset(): void {
    }

    setConfirmReplace(confirm: ConfirmDropReplace | undefined): void {
        this.setState({ confirm });
    }
}
