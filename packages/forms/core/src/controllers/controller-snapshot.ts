import { IController } from "./controller";
import { IActivePage } from "./navigation-controller";

/** What each controller keeps of a session snapshot, by its key; a package adds its own by declaration merging. */
export interface IControllerSnapshotMap {
    /** The page showing, by definition name and position, since page ids change on every load. */
    "navigation": Pick<IActivePage, "page" | "pageOrdinal">;
    /** The id of the side panel open. */
    "panel": string;
}

/** What the controllers keep of a session snapshot, by key; one with nothing to keep is left out. */
export type ControllerSnapshots = { readonly [K in keyof IControllerSnapshotMap]?: IControllerSnapshotMap[K] };

/** A controller keeping part of a session snapshot under its key. */
export interface ISnapshotController<K extends keyof IControllerSnapshotMap> extends IController {
    /** Puts back what it kept, once the form it belongs to is loaded. */
    restore(snapshot: IControllerSnapshotMap[K]): void;
    /** What it keeps now; nothing when there is nothing worth keeping. */
    snapshot(): IControllerSnapshotMap[K] | undefined;
}

/** Whether a controller keeps part of a session snapshot. */
export function isSnapshotController(controller: IController): controller is ISnapshotController<keyof IControllerSnapshotMap> {
    return "snapshot" in controller && "restore" in controller;
}
