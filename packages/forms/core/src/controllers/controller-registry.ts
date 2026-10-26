import { IController, IControllerToken, Controller, ControllerConstructor } from "./controller";
import { IControllerManager } from "./controller-manager";

/** Options for registering a controller. */
export interface IRegisterControllerOptions {
    /** The controllers its answers are worked out from, so a change to one is announced as a change to it too. */
    readonly dependencies?: ReadonlyArray<IControllerToken<IController>>;
    /** Whether the controller is created when a form loads rather than on first ask, for one observing the others. */
    readonly eager?: boolean;
}

/** Describes a registered controller type. Only descriptors are registered; the controllers themselves are created by each manager. */
export interface IControllerRegistration {
    /** The class a manager constructs. */
    readonly ctor: ControllerConstructor;
    /** The keys of the controllers it depends on. */
    readonly dependencies: ReadonlyArray<string>;
    /** Whether a manager creates the controller when a form is loaded rather than when it is first asked for. */
    readonly eager: boolean;
    /** The key the controller is registered under. */
    readonly key: string;
}

/** Registers a `Controller` class under its token's key; the manager constructs it with itself alone. The class must implement the token's interface. */
export function RegisterController<TController extends IController>(token: IControllerToken<TController>, options?: IRegisterControllerOptions) {
    return function (target: new (manager: IControllerManager) => Controller<object> & TController): void {
        ControllerRegistry.register(token.key, target, options);

        // defined on the class itself, which is what `Controller` checks, so a subclass never inherits its parent's key
        Object.defineProperty(target, "key", { value: token.key });
    };
}

/** Holds a descriptor for every controller type that has been registered, for a manager to create controllers from. */
export class ControllerRegistry {
    private static readonly registrations: Map<string, IControllerRegistration> = new Map<string, IControllerRegistration>();

    /** Gets the registration for the key, if there is one. */
    public static get(key: string): IControllerRegistration | undefined {
        return ControllerRegistry.registrations.get(key);
    }

    /** Gets the registrations that depend on the key. */
    public static getDependents(key: string): Array<IControllerRegistration> {
        return [...ControllerRegistry.registrations.values()].filter(registration => registration.dependencies.includes(key));
    }

    /** Gets the registrations a manager creates when a form is loaded. */
    public static getEager(): Array<IControllerRegistration> {
        return [...ControllerRegistry.registrations.values()].filter(registration => registration.eager);
    }

    /** Registers the class under the key, throwing if a different controller already holds it. */
    public static register(key: string, ctor: ControllerConstructor, options: IRegisterControllerOptions = {}): void {
        const existing = ControllerRegistry.registrations.get(key);

        // a hot reload re-registers a class of the same name; only a different name clashes
        if (existing && existing.ctor !== ctor && existing.ctor.name !== ctor.name) {
            throw new Error(`A controller is already registered under the key '${key}' (${existing.ctor.name}), so ${ctor.name} cannot be registered under it as well.`);
        }

        ControllerRegistry.registrations.set(key, { ctor, dependencies: (options.dependencies ?? []).map(token => token.key), eager: options.eager ?? false, key });
    }
}