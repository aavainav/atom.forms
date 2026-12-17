import { beforeEach, describe, expect, it } from "vitest";

import { createController, IController, IControllerToken, Controller, ControllerConstructor } from "../../src/controllers/controller";
import { ActivityEventArgs, ControllerActivity } from "../../src/controllers/controller-activity";
import { IControllerChangedEventArgs, IControllerManager, ControllerManager } from "../../src/controllers/controller-manager";
import { ControllerRegistry, RegisterController } from "../../src/controllers/controller-registry";
import { IDictationController } from "../../src/controllers/dictation-controller";
import { IDragAndDropController } from "../../src/controllers/drag-and-drop-controller";
import { IExternalEditorController } from "../../src/controllers/external-editor-controller";
import { IFormController } from "../../src/controllers/form-controller";
import { ILayoutController } from "../../src/controllers/layout-controller";
import { IMigrationController } from "../../src/controllers/migration-controller";
import { INavigationController } from "../../src/controllers/navigation-controller";
import { IPrintController } from "../../src/controllers/print-controller";
import { IRulesController } from "../../src/controllers/rules-controller";
import { createTestForm } from "../fixtures/citation-form";

/** Each fixture controller has its own key, since the registry is static; the manager's calls are logged in order. */
const log: Array<string> = [];

declare module "../../src/controllers/controller-activity" {
    interface IControllerActivityMap {
        /** A kind only these tests report. */
        "test-reported": { readonly note: string };
    }
}

/** Typed by the class, so the tests reach what only it offers. */
const IEchoController = createController<EchoController>("test-echo");

@RegisterController(IEchoController)
class EchoController extends Controller {
    protected readonly initialState = {};

    /** Hands back the manager the controller was created with, which the base class keeps protected. */
    getManager(): IControllerManager {
        return this.manager;
    }

    notify(): void {
        this.emitChanged();
    }

    report(note: string): void {
        this.emitActivity({ kind: "test-reported", note });
    }

    reset(): void {
        log.push("reset echo");
    }

    start(): void {
        log.push("start echo");
    }

    dispose(): void {
        log.push("dispose echo");
    }
}

const ILazyController = createController<LazyController>("test-lazy");

@RegisterController(ILazyController)
class LazyController extends Controller {
    protected readonly initialState = {};

    constructor(manager: IControllerManager) {
        super(manager);
        log.push("create lazy");
    }

    reset(): void {
        log.push("reset lazy");
    }

    dispose(): void {
        log.push("dispose lazy");
    }
}

const IEagerController = createController<EagerController>("test-eager");

@RegisterController(IEagerController, { eager: true })
class EagerController extends Controller {
    protected readonly initialState = {};

    starts = 0;
    startedWith?: string;

    constructor(manager: IControllerManager) {
        super(manager);
        log.push("create eager");
    }

    reset(): void {
    }

    /** Reads the form controller, which throws if the manager started this before one was loaded. */
    start(): void {
        this.starts += 1;
        this.startedWith = this.manager.getFormController().form.id;
    }
}

/** What the counter controller holds. */
interface ICounterState {
    readonly count: number;
    readonly label?: string;
}

/** A controller found by token, whose state the tests change directly. */
interface ICounterController extends IController {
    /** The state as it stands, which the base class keeps protected. */
    readonly state: Readonly<ICounterState>;

    change(changes: Partial<ICounterState>): void;
}

const ICounterController = createController<ICounterController>("test-counter");

@RegisterController(ICounterController)
class CounterController extends Controller<ICounterState> implements ICounterController {
    protected readonly initialState: ICounterState = { count: 0 };

    get state(): Readonly<ICounterState> {
        return this.current;
    }

    change(changes: Partial<ICounterState>): void {
        this.setState(changes);
    }

    reset(): void {
    }
}

/** A controller that says it changed when told to, for the dependency tests; each is registered under its own key below. */
abstract class Notifier extends Controller {
    protected readonly initialState = {};

    notify(): void {
        this.emitChanged();
    }

    reset(): void {
    }
}

const IFollowerController = createController<FollowerController>("test-follower");
const ISecondFollowerController = createController<SecondFollowerController>("test-second-follower");
const IJoinedController = createController<JoinedController>("test-joined");
const ICycleAController = createController<CycleAController>("test-cycle-a");
const ICycleBController = createController<CycleBController>("test-cycle-b");

/** Depends on the counter. */
@RegisterController(IFollowerController, { dependencies: [ICounterController] })
class FollowerController extends Notifier { }

/** Depends on the counter too, so the joined controller is reached by two paths. */
@RegisterController(ISecondFollowerController, { dependencies: [ICounterController] })
class SecondFollowerController extends Notifier { }

/** Depends on both followers. */
@RegisterController(IJoinedController, { dependencies: [IFollowerController, ISecondFollowerController] })
class JoinedController extends Notifier { }

/** Depends on the other half of the cycle. */
@RegisterController(ICycleAController, { dependencies: [ICycleBController] })
class CycleAController extends Notifier { }

/** Depends on the first half of the cycle. */
@RegisterController(ICycleBController, { dependencies: [ICycleAController] })
class CycleBController extends Notifier { }

/** Makes a fresh class named `Reloadable` on each call, the way a hot reload hands a module's class over again. */
function reloadable(): ControllerConstructor {
    return class Reloadable extends Controller { protected readonly initialState = {}; reset(): void { } };
}

/** The tokens of the controllers this package owns. */
const ownedTokens: ReadonlyArray<IControllerToken<IController>> = [IDictationController, IDragAndDropController, IExternalEditorController, IFormController, ILayoutController, IMigrationController, INavigationController, IPrintController, IRulesController];

beforeEach(() => {
    log.length = 0;
});

describe("RegisterController", () => {
    it("registers the class under its key and gives the class that key", () => {
        const registration = ControllerRegistry.get("test-echo");

        expect(registration?.ctor).toBe(EchoController);
        expect(registration?.eager).toBe(false);
        expect(EchoController.key).toBe("test-echo");
    });

    it("registers a controller as eager when asked to", () => {
        expect(ControllerRegistry.get("test-eager")?.eager).toBe(true);
        expect(ControllerRegistry.getEager().map(registration => registration.ctor)).toContain(EagerController);
    });

    it("registers a controller under its token's key", () => {
        expect(ControllerRegistry.get(ICounterController.key)?.ctor).toBe(CounterController);
        expect(CounterController.key).toBe("test-counter");
    });

    it("keeps the keys of the controllers a controller depends on, and none when it names none", () => {
        expect(ControllerRegistry.get("test-follower")?.dependencies).toEqual([ICounterController.key]);
        expect(ControllerRegistry.get("test-echo")?.dependencies).toEqual([]);
    });

    it("finds the controllers that depend on a key", () => {
        expect(ControllerRegistry.getDependents(ICounterController.key).map(registration => registration.ctor)).toEqual([FollowerController, SecondFollowerController]);
    });

    /** Their answers are worked out from the form and the tabs' order, so a change to either is a change to them. */
    it("has the layout and dictation controllers depend on the form and navigation controllers", () => {
        for (const token of [ILayoutController, IDictationController]) {
            expect(ControllerRegistry.get(token.key)?.dependencies).toEqual([IFormController.key, INavigationController.key]);
        }
    });

    it("registers the controllers this package owns under their keys", () => {
        for (const token of ownedTokens) {
            expect(ControllerRegistry.get(token.key)?.key).toBe(token.key);
        }
    });

    /** A controller's field initializers read `this.key`, so this also proves the base class has set it by the time they run. */
    it("creates every controller this package owns through a manager", async () => {
        const manager = new ControllerManager();
        manager.loadForm(await createTestForm());

        for (const token of ownedTokens) {
            expect(manager.getController<IController>(token).key).toBe(token.key);
        }
    });

    it("throws when a different controller already holds the key", () => {
        class Impostor extends Controller { protected readonly initialState = {}; reset(): void { } }

        expect(() => RegisterController(createController<IController>("test-echo"))(Impostor)).toThrowError(/already registered under the key 'test-echo'/);
    });

    it("accepts the class that already holds a key registering again", () => {
        expect(() => RegisterController(IEchoController)(EchoController)).not.toThrow();
    });

    /** A hot reload evaluates a controller's module again, so the same class name turning up for the key it holds is not a clash. */
    it("lets a class of the same name replace the one registered, as a hot reload does", () => {
        const first = reloadable();
        const second = reloadable();

        const token = createController<IController>("test-reloadable");

        RegisterController(token)(first);
        RegisterController(token)(second);

        expect(ControllerRegistry.get("test-reloadable")?.ctor).toBe(second);
    });
});

describe("Controller", () => {
    it("carries its key and is created with the manager that owns it", () => {
        const manager = new ControllerManager();
        const controller = manager.getController<EchoController>(IEchoController);

        expect(controller.key).toBe("test-echo");
        expect(controller.getManager()).toBe(manager);
    });

    it("raises onChanged when it says it changed", () => {
        const controller = new ControllerManager().getController<EchoController>(IEchoController);
        let raised = 0;
        controller.onChanged(() => { raised += 1; });

        controller.notify();

        expect(raised).toBe(1);
    });

    it("raises onActivity when it reports something", () => {
        const controller = new ControllerManager().getController<EchoController>(IEchoController);
        const reported: Array<ControllerActivity> = [];
        controller.onActivity(activity => reported.push(activity));

        controller.report("hello");

        expect(reported).toEqual([{ kind: "test-reported", note: "hello" }]);
    });

    it("refuses to be created without a key", () => {
        class Unregistered extends Controller { protected readonly initialState = {}; reset(): void { } }

        expect(() => new Unregistered(new ControllerManager())).toThrowError(/Unregistered has no key/);
    });

    /** The key is defined on the decorated class itself, so a subclass that skips the decorator does not silently share its parent's. */
    it("does not inherit its parent's key", () => {
        class Child extends EchoController { }

        expect(() => new Child(new ControllerManager())).toThrowError(/Child has no key/);
    });

    it("is found by its token", () => {
        expect(new ControllerManager().getController<ICounterController>(ICounterController)).toBeInstanceOf(CounterController);
    });

    describe("setState", () => {
        it("starts from its initial state, frozen", () => {
            const controller = new ControllerManager().getController<ICounterController>(ICounterController);

            expect(controller.state).toEqual({ count: 0 });
            expect(Object.isFrozen(controller.state)).toBe(true);
        });

        it("lays the changes over the state and raises onChanged once", () => {
            const controller = new ControllerManager().getController<ICounterController>(ICounterController);
            let raised = 0;
            controller.onChanged(() => { raised += 1; });

            controller.change({ count: 2, label: "two" });

            expect(controller.state).toEqual({ count: 2, label: "two" });
            expect(Object.isFrozen(controller.state)).toBe(true);
            expect(raised).toBe(1);
        });

        it("keeps the same state and raises nothing when no change differs", () => {
            const controller = new ControllerManager().getController<ICounterController>(ICounterController);
            controller.change({ count: 1 });
            const before = controller.state;
            let raised = 0;
            controller.onChanged(() => { raised += 1; });

            controller.change({ count: 1 });
            controller.change({});

            expect(controller.state).toBe(before);
            expect(raised).toBe(0);
        });

        it("goes back to its initial state when disposed", () => {
            const controller = new ControllerManager().getController<ICounterController>(ICounterController);
            controller.change({ count: 3 });

            controller.dispose();

            expect(controller.state).toEqual({ count: 0 });
        });
    });
});

describe("ControllerManager", () => {
    describe("getController", () => {
        it("creates a controller the first time its token is asked for and hands back the same one after", () => {
            const manager = new ControllerManager();

            expect(manager.getController<EchoController>(IEchoController)).toBe(manager.getController<EchoController>(IEchoController));
        });

        it("keeps a controller to the manager that made it", () => {
            expect(new ControllerManager().getController<EchoController>(IEchoController)).not.toBe(new ControllerManager().getController<EchoController>(IEchoController));
        });

        it("does not create a controller nobody has asked for", () => {
            const manager = new ControllerManager();

            expect(log).not.toContain("create lazy");

            expect(manager.getController<LazyController>(ILazyController)).toBeInstanceOf(LazyController);
            expect(log).toContain("create lazy");
        });

        it("starts a controller once, when it is created", () => {
            const manager = new ControllerManager();

            manager.getController<EchoController>(IEchoController);
            manager.getController<EchoController>(IEchoController);

            expect(log.filter(entry => entry === "start echo")).toHaveLength(1);
        });

        it("throws for a token nothing is registered under", () => {
            expect(() => new ControllerManager().getController<IController>(createController<IController>("test-nothing"))).toThrowError(/No controller is registered under the key 'test-nothing'/);
        });
    });

    describe("onActivity", () => {
        it("relays what any of its controllers reports", () => {
            const manager = new ControllerManager();
            const relayed: Array<ActivityEventArgs> = [];
            manager.onActivity(args => relayed.push(args));

            manager.getController<EchoController>(IEchoController).report("hello");

            expect(relayed).toEqual([{ activity: { kind: "test-reported", note: "hello" } }]);
        });

        it("stops relaying a controller once it is disposed", () => {
            const manager = new ControllerManager();
            const controller = manager.getController<EchoController>(IEchoController);
            const relayed: Array<ActivityEventArgs> = [];
            manager.onActivity(args => relayed.push(args));

            manager.disposeController(IEchoController);
            controller.report("hello");

            expect(relayed).toEqual([]);
        });
    });

    describe("onError", () => {
        /** Core shows nothing itself; the host listens and tells the user. */
        it("relays what failed for the user, to whoever shows them", () => {
            const manager = new ControllerManager();
            const reported: Array<string> = [];
            manager.onError(message => reported.push(message));

            manager.reportError("These pages are locked");

            expect(reported).toEqual(["These pages are locked"]);
        });
    });

    describe("loadForm", () => {
        it("creates an eager controller once a form is loaded, with the form controller already in place", async () => {
            const manager = new ControllerManager();
            const form = await createTestForm();

            expect(log).not.toContain("create eager");

            manager.loadForm(form);

            // it read the form controller in start, which throws if the form controller had not been created yet
            expect(manager.getController<EagerController>(IEagerController).startedWith).toBe(form.id);
        });

        it("starts an eager controller once however many times the same form is loaded", async () => {
            const manager = new ControllerManager();
            const form = await createTestForm();

            manager.loadForm(form);
            manager.loadForm(form);

            expect(manager.getController<EagerController>(IEagerController).starts).toBe(1);
        });

        it("hands back the same form controller for the same form", async () => {
            const manager = new ControllerManager();
            const form = await createTestForm();

            expect(manager.loadForm(form)).toBe(manager.loadForm(form));
        });

        /** The form and rules controllers belong to a form; an eager controller observes across forms, so it stays. */
        it("replaces the form and rules controllers for a different form but keeps the others", async () => {
            const manager = new ControllerManager();
            const first = manager.loadForm(await createTestForm());
            const rules = manager.getRulesController();
            const eager = manager.getController<EagerController>(IEagerController);

            const second = manager.loadForm(await createTestForm());

            expect(second).not.toBe(first);
            expect(manager.getRulesController()).not.toBe(rules);
            expect(manager.getController<EagerController>(IEagerController)).toBe(eager);
        });
    });

    describe("role", () => {
        it("is a viewer until the host says otherwise, the least a user can be", () => {
            expect(new ControllerManager().role).toBe("viewer");
        });

        it("is what the host set", () => {
            const manager = new ControllerManager();

            manager.setRole("reviewer");

            expect(manager.role).toBe("reviewer");
        });
    });

    describe("getFormController", () => {
        it("throws until a form has been loaded", () => {
            expect(() => new ControllerManager().getFormController()).toThrowError(/A form must be loaded/);
        });

        it("still throws when the form controller was created through its token before a form was loaded", () => {
            const manager = new ControllerManager();

            expect(() => manager.getController<IFormController>(IFormController).form).toThrowError(/A form must be loaded/);
            expect(() => manager.getFormController()).toThrowError(/A form must be loaded/);
        });
    });

    describe("onControllerChanged", () => {
        it("carries the key of the controller that changed", () => {
            const manager = new ControllerManager();
            const events: Array<IControllerChangedEventArgs> = [];
            manager.onControllerChanged(event => events.push(event));

            const echo = manager.getController<EchoController>(IEchoController);
            echo.notify();
            manager.getController<IPrintController>(IPrintController).begin({ copyId: "fake-copy", copyName: "Fake copy", layout: "top-down", printedAt: new Date(2026, 11, 12, 14, 5), redacts: [] });

            expect(events.map(event => event.key)).toEqual(["test-echo", "print"]);
            expect(events[0].controller).toBe(echo);
        });

        /** Seeding raises nothing, so this is how an observer learns the form was replaced. */
        it("announces the form controller when a form is loaded, and again for a different form, but not for the same one", async () => {
            const manager = new ControllerManager();
            const events: Array<IControllerChangedEventArgs> = [];
            manager.onControllerChanged(event => events.push(event));
            const form = await createTestForm();

            manager.loadForm(form);
            manager.loadForm(form);

            expect(events.map(event => event.key)).toEqual([IFormController.key]);

            manager.loadForm(await createTestForm());

            expect(events.map(event => event.key)).toEqual([IFormController.key, IFormController.key]);
            expect(events[1].controller).toBe(manager.getFormController());
        });

        it("announces a controller that depends on the one that changed, after it", () => {
            const manager = new ControllerManager();
            const events: Array<IControllerChangedEventArgs> = [];
            const follower = manager.getController<FollowerController>(IFollowerController);
            manager.onControllerChanged(event => events.push(event));

            manager.getController<ICounterController>(ICounterController).change({ count: 1 });

            expect(events.map(event => event.key)).toEqual([ICounterController.key, IFollowerController.key]);
            expect(events[1].controller).toBe(follower);
        });

        /** Reading a controller creates it, so one never created has nothing reading it. */
        it("does not announce a dependent that was never created", () => {
            const manager = new ControllerManager();
            const events: Array<IControllerChangedEventArgs> = [];
            manager.onControllerChanged(event => events.push(event));

            manager.getController<ICounterController>(ICounterController).change({ count: 1 });

            expect(events.map(event => event.key)).toEqual([ICounterController.key]);
        });

        it("follows dependents of dependents, announcing one reached two ways once", () => {
            const manager = new ControllerManager();
            const events: Array<IControllerChangedEventArgs> = [];
            manager.getController<FollowerController>(IFollowerController);
            manager.getController<SecondFollowerController>(ISecondFollowerController);
            manager.getController<JoinedController>(IJoinedController);
            manager.onControllerChanged(event => events.push(event));

            manager.getController<ICounterController>(ICounterController).change({ count: 1 });

            expect(events.map(event => event.key)).toEqual([ICounterController.key, IFollowerController.key, ISecondFollowerController.key, IJoinedController.key]);
        });

        it("announces each controller of a cycle once", () => {
            const manager = new ControllerManager();
            const events: Array<IControllerChangedEventArgs> = [];
            const first = manager.getController<CycleAController>(ICycleAController);
            manager.getController<CycleBController>(ICycleBController);
            manager.onControllerChanged(event => events.push(event));

            first.notify();

            expect(events.map(event => event.key)).toEqual([ICycleAController.key, ICycleBController.key]);
        });

        it("announces the layout and dictation controllers when the tabs change", () => {
            const manager = new ControllerManager();
            const events: Array<IControllerChangedEventArgs> = [];
            manager.getController<ILayoutController>(ILayoutController);
            manager.getController<IDictationController>(IDictationController);
            manager.onControllerChanged(event => events.push(event));

            manager.getController<INavigationController>(INavigationController).setActivePage("page-1");

            expect(events.map(event => event.key).sort()).toEqual([IDictationController.key, ILayoutController.key, INavigationController.key].sort());
        });

        it("stops re-broadcasting a controller once it has been disposed", () => {
            const manager = new ControllerManager();
            const events: Array<IControllerChangedEventArgs> = [];
            manager.onControllerChanged(event => events.push(event));
            const echo = manager.getController<EchoController>(IEchoController);

            manager.disposeController(IEchoController);
            echo.notify();

            expect(events).toHaveLength(0);
        });
    });

    describe("dispose", () => {
        /** A controller that observes another is released before what it observes. */
        it("disposes the controllers last created first", () => {
            const manager = new ControllerManager();
            manager.getController<EchoController>(IEchoController);
            manager.getController<LazyController>(ILazyController);
            log.length = 0;

            manager.dispose();

            expect(log).toEqual(["dispose lazy", "dispose echo"]);
        });
    });

    describe("reset", () => {
        /** A different report in the same manager: each controller clears what it held of the last, and stays the same object. */
        it("resets every controller created so far, and creates none", () => {
            const manager = new ControllerManager();
            const echo = manager.getController<EchoController>(IEchoController);
            log.length = 0;

            manager.reset();

            expect(log).toEqual(["reset echo"]);
            expect(manager.getController<EchoController>(IEchoController)).toBe(echo);
        });
    });

    describe("retain, release and close", () => {
        /** A manager, and how many times it has said it closed. */
        function watched() {
            const manager = new ControllerManager();
            const closed = { count: 0 };
            manager.onClosed(() => { closed.count += 1; });

            return { closed, manager };
        }

        it("closes a microtask after the last thing holding it lets go", async () => {
            const { closed, manager } = watched();

            manager.retain();
            manager.release();

            expect(closed.count).toBe(0);

            await Promise.resolve();

            expect(closed.count).toBe(1);
        });

        it("does not close while something else still holds it", async () => {
            const { closed, manager } = watched();

            manager.retain();
            manager.retain();
            manager.release();
            await Promise.resolve();

            expect(closed.count).toBe(0);

            manager.release();
            await Promise.resolve();

            expect(closed.count).toBe(1);
        });

        /** React's development remount lets go and holds again at once, which is not the report editor going. */
        it("does not close when something holds it again before the microtask", async () => {
            const { closed, manager } = watched();

            manager.retain();
            manager.release();
            manager.retain();
            await Promise.resolve();

            expect(closed.count).toBe(0);
        });

        it("closes at once when asked, and only once however many reasons there are", async () => {
            const { closed, manager } = watched();

            manager.retain();
            manager.close();

            expect(closed.count).toBe(1);

            manager.close();
            manager.release();
            await Promise.resolve();

            expect(closed.count).toBe(1);
        });

        it("closes again when it is held again after it closed", () => {
            const { closed, manager } = watched();

            manager.retain();
            manager.close();
            manager.retain();
            manager.close();

            expect(closed.count).toBe(2);
        });
    });

    describe("attach", () => {
        it("runs setup once for a key, however often it is attached", () => {
            const manager = new ControllerManager();
            let setups = 0;
            const setup = (): (() => void) => { setups += 1; return () => undefined; };

            manager.attach("test-key", setup);
            manager.attach("test-key", setup);

            expect(setups).toBe(1);
        });

        /** Lets go of the manager the way a report editor unmounting does. */
        async function letGo(manager: ControllerManager): Promise<void> {
            manager.retain();
            manager.release();
            await Promise.resolve();
        }

        it("runs each teardown when the manager is let go, after it says it closed, last attached first", async () => {
            const manager = new ControllerManager();
            const order: Array<string> = [];
            manager.onClosed(() => order.push("closed"));
            manager.attach("first", () => () => order.push("first"));
            manager.attach("second", () => () => order.push("second"));

            expect(order).toEqual([]);

            await letGo(manager);

            expect(order).toEqual(["closed", "second", "first"]);
        });

        it("keeps what is attached when the manager is closed, since a page put away may come back", async () => {
            const manager = new ControllerManager();
            let teardowns = 0;
            manager.attach("test-key", () => () => { teardowns += 1; });

            manager.retain();
            manager.close();

            expect(teardowns).toBe(0);

            manager.release();
            await Promise.resolve();

            expect(teardowns).toBe(1);
        });

        it("runs a teardown once, however many times the manager is let go", async () => {
            const manager = new ControllerManager();
            let teardowns = 0;
            manager.attach("test-key", () => () => { teardowns += 1; });

            await letGo(manager);
            await letGo(manager);

            expect(teardowns).toBe(1);
        });

        it("attaches a key again once the manager has been let go", async () => {
            const manager = new ControllerManager();
            let setups = 0;
            const setup = (): (() => void) => { setups += 1; return () => undefined; };

            manager.attach("test-key", setup);
            await letGo(manager);
            manager.attach("test-key", setup);

            expect(setups).toBe(2);
        });
    });

    describe("arrival", () => {
        it("holds how the form arrived until it is told otherwise", () => {
            const manager = new ControllerManager();
            const arrival = { kind: "started", formId: "form-1", reason: "open" } as const;

            expect(manager.arrival).toBeUndefined();

            manager.setArrival(arrival);

            expect(manager.arrival).toBe(arrival);

            manager.setArrival(undefined);

            expect(manager.arrival).toBeUndefined();
        });
    });

    describe("reopen", () => {
        /** A manager, and how many times it has said it was shown again. */
        function watched() {
            const manager = new ControllerManager();
            const opened = { count: 0 };
            manager.onOpened(() => { opened.count += 1; });

            return { manager, opened };
        }

        it("says a manager that was closed is shown again", () => {
            const { manager, opened } = watched();

            manager.retain();
            manager.close();
            manager.reopen();

            expect(opened.count).toBe(1);
        });

        it("says nothing for a manager that is not closed", () => {
            const { manager, opened } = watched();

            manager.retain();
            manager.reopen();

            expect(opened.count).toBe(0);
        });

        it("says it once, however many times it is asked", () => {
            const { manager, opened } = watched();

            manager.retain();
            manager.close();
            manager.reopen();
            manager.reopen();

            expect(opened.count).toBe(1);
        });

        it("lets the manager close again afterwards", () => {
            const manager = new ControllerManager();
            let closed = 0;
            manager.onClosed(() => { closed += 1; });

            manager.retain();
            manager.close();
            manager.reopen();
            manager.close();

            expect(closed).toBe(2);
        });
    });
});
