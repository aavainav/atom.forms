import { EventEmitter, IEvent } from "@common/event-emitter";

import { ControllerActivity } from "./controller-activity";
import { IControllerManager } from "./controller-manager";

/** The keys identifying the controllers this package registers; a controller from another package brings a key of its own. */
export const ControllerKey = {
    dictation: "dictation",
    dragAndDrop: "drag-and-drop",
    externalEditor: "external-editor",
    layout: "layout",
    form: "form",
    migration: "migration",
    navigation: "navigation",
    rules: "rules"
} as const;

/** Defines a controller owned by a controller manager. */
export interface IController {
    /** The key the controller is registered under. */
    readonly key: string;
    /** An event that is raised when the controller's state changes. */
    readonly onChanged: IEvent<void>;

    /** Releases any resources held by the controller. */
    dispose(): void;
}

/** Names a controller, the way a shrub service token names a service: the key it is registered and found under, and the interface it is reached by. */
export interface IControllerToken<TController extends IController> {
    /** The key the controller is registered under. */
    readonly key: string;
    /** Never set, as on a shrub service token; it carries the interface, so a lookup by the token comes back typed. */
    readonly controller?: TController;
}

/** A controller class as a manager constructs it: with the manager itself and nothing else. */
export type ControllerConstructor = new (manager: IControllerManager) => Controller<object>;

/** Creates the token naming a controller; declare it beside the controller's class, so importing the token registers the class. */
export function createController<TController extends IController>(key: string): IControllerToken<TController> {
    return { key };
}

/** The base of every controller: keyed by `@RegisterController`, constructed with the manager alone; read other controllers in `start`, not the constructor. Its state is one frozen object, changed only through `setState`. */
export abstract class Controller<TState extends object = object> implements IController {
    /** The key the class was registered under. Defined on the class itself by `RegisterController`, so a subclass never inherits its parent's. */
    declare static readonly key: string;

    private readonly _activity: EventEmitter<ControllerActivity>;
    private readonly _changed: EventEmitter<void>;
    private _current?: Readonly<TState>;
    /** The last value seen for each thing reported on change, by name. */
    private readonly lastSeen = new Map<string, string>();

    /** What the controller holds before anything changes it, and again once it is disposed. */
    protected abstract readonly initialState: TState;

    readonly key: string;

    constructor(protected readonly manager: IControllerManager) {
        const ctor = new.target;

        if (!Object.prototype.hasOwnProperty.call(ctor, "key")) {
            throw new Error(`${ctor.name} has no key; register it with @RegisterController before a manager creates it.`);
        }

        this.key = ctor.key;
        this._changed = new EventEmitter<void>(`${this.key}:changed`);
        this._activity = new EventEmitter<ControllerActivity>(`${this.key}:activity`);
    }

    /** Raised when the controller reports something that happened, which its manager relays as `onActivity`. */
    get onActivity(): IEvent<ControllerActivity> {
        return this._activity.event;
    }

    get onChanged(): IEvent<void> {
        return this._changed.event;
    }

    /** The state as it stands: frozen, and the same object until `setState` changes something. */
    protected get current(): Readonly<TState> {
        this._current ??= Object.freeze({ ...this.initialState });
        return this._current;
    }

    /** Resets the state and forgets what it reported on change; a controller that holds more calls this from its own. */
    public dispose(): void {
        this._current = undefined;
        this.lastSeen.clear();
    }

    /** Called once after creation, when every other controller is reachable; observe here, raise nothing, as it can run during render. */
    public start(): void {
    }

    /** Reports something that happened, for whatever observes the manager to record. */
    protected emitActivity(activity: ControllerActivity): void {
        this._activity.emit(activity);
    }

    /** Raises `onChanged`. */
    protected emitChanged(): void {
        this._changed.emit();
    }

    /** Forgets the last value seen for the name, so the next is only remembered: for when something else has already said the change. */
    protected forgetChange(name: string): void {
        this.lastSeen.delete(name);
    }

    /** Reports the activity when the value named differs from the last one seen. The first value seen for a name is only remembered, since it is how the report arrived, not something the officer did. */
    protected reportChange(name: string, value: string, activity: ControllerActivity): void {
        const last = this.lastSeen.get(name);
        this.lastSeen.set(name, value);

        if (last !== undefined && last !== value) {
            this.emitActivity(activity);
        }
    }

    /** The one way a controller changes its state: when any change differs, the state is replaced and `onChanged` raised once. */
    protected setState(changes: Partial<TState>): void {
        const current = this.current;

        for (const key in changes) {
            if (!Object.is(current[key], changes[key])) {
                this._current = Object.freeze({ ...current, ...changes });
                this.emitChanged();
                return;
            }
        }
    }
}
