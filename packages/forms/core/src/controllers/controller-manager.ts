import { EventEmitter, IEvent, IEventListener } from "@common/event-emitter";

import { IController, IControllerToken, ControllerKey } from "./controller";
import { ActivityEventArgs } from "./controller-activity";
import { ControllerRegistry } from "./controller-registry";
import { isSnapshotController, ControllerSnapshots, IControllerSnapshotMap } from "./controller-snapshot";
import { IDictationController } from "./dictation-controller";
import { IDragAndDropController } from "./drag-and-drop-controller";
import { IExternalEditorController } from "./external-editor-controller";
import { FormController, IFormController } from "./form-controller";
import { ILayoutController } from "./layout-controller";
import { IMigrationController } from "./migration-controller";
import { INavigationController } from "./navigation-controller";
import { IPrintController } from "./print-controller";

import { IActor } from "../models/actor";
import { FormModel } from "../models/form";
import { FormArrival } from "../models/form-arrival";
import { ReportRole } from "../models/report-role";
import { IUserPreferences } from "../models/user-preferences";
import { RuleCollection } from "../validation/rule-collection";
import { IRulesController, RulesController } from "./rules-controller";

// side-effect imports that register this package's controllers
import "./dictation-controller";
import "./drag-and-drop-controller";
import "./external-editor-controller";
import "./form-controller";
import "./layout-controller";
import "./migration-controller";
import "./navigation-controller";
import "./print-controller";
import "./rules-controller";

/** Describes which controller raised a change through its manager. */
export interface IControllerChangedEventArgs {
    /** The key the controller is registered under. */
    readonly key: string;
    /** The controller that changed. */
    readonly controller: IController;
}

/** Defines the manager that creates and caches the controllers belonging to a single form. */
export interface IControllerManager {
    /** How the form now in the manager arrived, as whoever loaded it said. Controllers read it as they open a form, so set it before the form is loaded. */
    readonly arrival: FormArrival | undefined;
    /** Raised when a controller owned by this manager reports something that happened, or an update names what it was. Unlike `onControllerChanged`, it survives the form controller itself being replaced. */
    readonly onActivity: IEvent<ActivityEventArgs>;
    /** Raised once when the manager is really let go: everything that retained it has released it and nothing retained it again by the next microtask, or `close` was called. */
    readonly onClosed: IEvent<void>;
    /** An event that is raised when any controller owned by this manager changes. */
    readonly onControllerChanged: IEvent<IControllerChangedEventArgs>;
    /** Raised when something done for the user failed, with what went wrong, for the host to show them. */
    readonly onError: IEvent<string>;
    /** Raised when a manager that was closed is shown again, as when the browser restores its page from the cache. */
    readonly onOpened: IEvent<void>;
    /** Raised whenever `setPreferences` is called, with the value it was set to. `@forms/report-viewer` listens for this to persist a change, so a caller past that point never has to reach for storage itself. */
    readonly onPreferencesChanged: IEvent<IUserPreferences | undefined>;
    /** The current user's own settings, carried across every report they open. `@forms/report-viewer` resolves it (from a host's own store, or its own default) and sets it before a form is loaded. */
    readonly preferences: IUserPreferences | undefined;
    /** How the user stands to this report, as the host said; a viewer until it says. Controllers read it when they act, so set it before a form is loaded, as the user is. */
    readonly role: ReportRole;
    /** Who is using the report, as the host said, or undefined when it did not. Controllers read it when they act, so set it before a form is loaded for what the load records to carry it. */
    readonly user: IActor | undefined;

    /** Gets the form controller, which owns the form model. The caller asserts the form type. */
    getFormController<TForm extends FormModel<any> = FormModel<any>>(): IFormController<TForm>;

    /** Gets the controller the token names, typed as its interface, creating it on first ask; throws when none is registered. */
    getController<TController extends IController>(token: IControllerToken<TController>): TController;
    /** Gets the controller registered under `key`; tokens replace this once every controller has one. */
    getController<TController extends IController>(key: string): TController;
    /** Gets the controller that sends what an officer says to the report's boxes. */
    getDictationController(): IDictationController;
    /** Gets the drag-and-drop controller for the form. */
    getDragAndDropController(): IDragAndDropController;
    /** Gets the controller holding the host's opener for third-party editors. */
    getExternalEditorController(): IExternalEditorController;
    /** Gets the controller holding how the report is laid out, as paper or a wizard. */
    getLayoutController(): ILayoutController;
    /** Gets the controller that brings reports from earlier editions up to the loaded form's. */
    getMigrationController(): IMigrationController;
    /** Gets the navigation controller, which carries a one-shot instruction to show a specific page and focus a specific field on it. */
    getNavigationController(): INavigationController;
    /** Gets the print controller, which puts the form into its print layout. */
    getPrintController(): IPrintController;
    /** Gets the rules controller, which reads the form the form controller currently holds. */
    getRulesController(ruleCollection?: RuleCollection): IRulesController;

    /** Points the manager at its form, resetting the controllers for a different one; a repeat load is a no-op, and eager controllers start here. */
    loadForm<TForm extends FormModel<any>>(form: TForm): IFormController<TForm>;
    /** Runs `setup` once for the key and its teardown when the manager is let go for good, after `onClosed`. The same key again does nothing, so a remount does not attach twice. */
    attach(key: string, setup: () => () => void): void;
    /** Closes the manager now, as when the page is put away. It closes once, however many reasons there are. What is attached stays attached, since a page put away may come back. */
    close(): void;
    /** Says one thing is done with the manager. It closes, and lets go of what is attached, a microtask later unless something retains it again by then, as React's development remount does. */
    release(): void;
    /** Says a closed manager is being shown again, as when the browser restores its page from the cache. Does nothing for one that is not closed. */
    reopen(): void;
    /** Says something done for the user failed, for whoever shows them. */
    reportError(message: string): void;
    /** Hands each controller back what it kept of a session snapshot, once the form is loaded. */
    restoreSnapshot(snapshots: ControllerSnapshots): void;
    /** Says something is showing the manager, such as a mounted viewer. */
    retain(): void;
    /** Sets how the form about to be shown arrived. */
    setArrival(arrival: FormArrival | undefined): void;
    /** Sets the current user's own settings. */
    setPreferences(preferences: IUserPreferences | undefined): void;
    /** Sets how the user stands to this report. */
    setRole(role: ReportRole): void;
    /** Sets who is using the report. */
    setUser(user: IActor | undefined): void;
    /** Gathers what each controller keeps of a session snapshot, by key. */
    takeSnapshot(): ControllerSnapshots;

    /** Disposes every controller owned by this manager. */
    dispose(): void;
    /** Disposes the controller registered under the specified key, if one has been created. */
    disposeController(key: string): void;
}

export class ControllerManager implements IControllerManager {
    private readonly attachments = new Map<string, () => void>();
    private readonly controllers: Map<string, [IController, IEventListener]> = new Map<string, [IController, IEventListener]>();

    private readonly _activity = new EventEmitter<ActivityEventArgs>("controller-manager:activity");
    private readonly _closed = new EventEmitter<void>("controller-manager:closed");
    private readonly _controllerChanged = new EventEmitter<IControllerChangedEventArgs>("controller-manager:controller-changed");
    private readonly _error = new EventEmitter<string>("controller-manager:error");
    private readonly _opened = new EventEmitter<void>("controller-manager:opened");
    private readonly _preferencesChanged = new EventEmitter<IUserPreferences | undefined>("controller-manager:preferences-changed");
    
    private isClosed = false;
    private retained = 0;
    private _arrival?: FormArrival;
    private _preferences?: IUserPreferences;
    // until a host says otherwise, the least it can be, so a manager used without the report viewer offers nothing it shouldn't
    private _role: ReportRole = "viewer";
    private _user?: IActor;

    get arrival(): FormArrival | undefined {
        return this._arrival;
    }

    get onActivity(): IEvent<ActivityEventArgs> {
        return this._activity.event;
    }

    get onClosed(): IEvent<void> {
        return this._closed.event;
    }

    get onControllerChanged(): IEvent<IControllerChangedEventArgs> {
        return this._controllerChanged.event;
    }

    get onError(): IEvent<string> {
        return this._error.event;
    }

    get onOpened(): IEvent<void> {
        return this._opened.event;
    }

    get onPreferencesChanged(): IEvent<IUserPreferences | undefined> {
        return this._preferencesChanged.event;
    }

    get preferences(): IUserPreferences | undefined {
        return this._preferences;
    }

    get role(): ReportRole {
        return this._role;
    }

    get user(): IActor | undefined {
        return this._user;
    }

    public loadForm<TForm extends FormModel<any>>(form: TForm): IFormController<TForm> {
        const existing = this.controllers.get(ControllerKey.form)?.[0] as FormController<TForm> | undefined;

        // compared by id, so only a different form resets the controllers
        const isNewForm = !existing?.isLoaded || existing.form.id !== form.id;

        if (existing?.isLoaded && isNewForm) {
            this.disposeController(ControllerKey.form);
            this.disposeController(ControllerKey.rules);
        }

        const controller = this.getController<FormController<TForm>>(ControllerKey.form);

        if (isNewForm) {
            controller.setNotifier(args => this._activity.emit(args));
        }

        controller.load(form);

        // created once the form controller exists, so an observer can read it on start
        for (const registration of ControllerRegistry.getEager()) {
            this.getController(registration.key);
        }

        // seeding raises nothing, so this is how an observer learns the form was replaced
        if (isNewForm) {
            this._controllerChanged.emit({ key: ControllerKey.form, controller });
        }

        return controller;
    }

    public getFormController<TForm extends FormModel<any> = FormModel<any>>(): IFormController<TForm> {
        const controller = this.controllers.get(ControllerKey.form)?.[0] as FormController<TForm> | undefined;
        if (!controller?.isLoaded) {
            throw new Error("A form must be loaded before the form controller can be used.");
        }

        return controller;
    }

    public getController<TController extends IController>(token: IControllerToken<TController>): TController;
    public getController<TController extends IController>(key: string): TController;
    public getController<TController extends IController>(tokenOrKey: IControllerToken<TController> | string): TController {
        const key = typeof tokenOrKey === "string" ? tokenOrKey : tokenOrKey.key;
        let item = this.controllers.get(key);

        if (!item) {
            const registration = ControllerRegistry.get(key);
            if (!registration) {
                throw new Error(`No controller is registered under the key '${key}'.`);
            }

            const controller = new registration.ctor(this);
            const changed = controller.onChanged(() => this._controllerChanged.emit({ key, controller }));
            const activity = controller.onActivity(reported => this._activity.emit({ activity: reported }));
            const listener: IEventListener = { remove: () => { changed.remove(); activity.remove(); } };

            item = [controller, listener];
            this.controllers.set(key, item);

            // started only once it can be found through the manager, so it may ask for the controllers it observes
            controller.start();
        }

        return <TController>item[0];
    }

    public getDictationController(): IDictationController {
        return this.getController<IDictationController>(ControllerKey.dictation);
    }

    public getDragAndDropController(): IDragAndDropController {
        return this.getController<IDragAndDropController>(ControllerKey.dragAndDrop);
    }

    public getExternalEditorController(): IExternalEditorController {
        return this.getController<IExternalEditorController>(ControllerKey.externalEditor);
    }

    public getLayoutController(): ILayoutController {
        return this.getController<ILayoutController>(ControllerKey.layout);
    }

    public getMigrationController(): IMigrationController {
        return this.getController<IMigrationController>(ControllerKey.migration);
    }

    public getNavigationController(): INavigationController {
        return this.getController<INavigationController>(ControllerKey.navigation);
    }

    public getPrintController(): IPrintController {
        return this.getController(IPrintController);
    }

    public getRulesController(ruleCollection?: RuleCollection): IRulesController {
        // asked first so that a form which has not been loaded fails here, with its own message
        this.getFormController();

        const controller = this.getController<RulesController>(ControllerKey.rules);

        if (ruleCollection) {
            controller.ruleCollection = ruleCollection;
        }

        return controller;
    }

    public attach(key: string, setup: () => () => void): void {
        if (!this.attachments.has(key)) {
            this.attachments.set(key, setup());
        }
    }

    public close(): void {
        if (this.isClosed) {
            return;
        }

        this.isClosed = true;
        this._closed.emit();
    }

    public release(): void {
        this.retained -= 1;

        queueMicrotask(() => {
            if (this.retained <= 0) {
                this.close();
                this.detach();
            }
        });
    }

    public reopen(): void {
        if (!this.isClosed) {
            return;
        }

        this.isClosed = false;
        this._opened.emit();
    }

    public reportError(message: string): void {
        this._error.emit(message);
    }

    public restoreSnapshot(snapshots: ControllerSnapshots): void {
        for (const [key, kept] of Object.entries(snapshots)) {
            const controller = this.getController(key);

            if (kept !== undefined && isSnapshotController(controller)) {
                controller.restore(kept);
            }
        }
    }

    public retain(): void {
        this.retained += 1;
        this.isClosed = false;
    }

    public setArrival(arrival: FormArrival | undefined): void {
        this._arrival = arrival;
    }

    public setPreferences(preferences: IUserPreferences | undefined): void {
        this._preferences = preferences;
        this._preferencesChanged.emit(preferences);
    }

    public setRole(role: ReportRole): void {
        this._role = role;
    }

    public setUser(user: IActor | undefined): void {
        this._user = user;
    }

    public takeSnapshot(): ControllerSnapshots {
        const snapshots: Partial<Record<keyof IControllerSnapshotMap, IControllerSnapshotMap[keyof IControllerSnapshotMap]>> = {};

        for (const [key, [controller]] of this.controllers) {
            const kept = isSnapshotController(controller) ? controller.snapshot() : undefined;

            if (kept !== undefined) {
                snapshots[key as keyof IControllerSnapshotMap] = kept;
            }
        }

        // each controller keeps the shape its own key declares
        return snapshots as ControllerSnapshots;
    }

    public dispose(): void {
        // last created first, so a controller that observes another is released before what it observes
        for (const [controller, listener] of [...this.controllers.values()].reverse()) {
            listener.remove();
            controller.dispose();
        }

        this.controllers.clear();
    }

    public disposeController(key: string): void {
        const item = this.controllers.get(key);

        if (item) {
            item[1].remove();
            item[0].dispose();
            this.controllers.delete(key);
        }
    }

    private detach(): void {
        // after `onClosed`, last attached first, so what is said as it closes still reaches what it was attached for
        for (const teardown of [...this.attachments.values()].reverse()) {
            teardown();
        }

        this.attachments.clear();
    }
}
