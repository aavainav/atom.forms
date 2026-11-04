import { IFormIdentity } from "@forms/core";

/** Where one catalog form is reachable in this app. */
export interface IFormRoute {
    /** The form the route renders. The version is pinned so the route cannot drift onto a newer one the catalog picks up. */
    readonly identity: Required<IFormIdentity>;
    /** The route's path, relative to the app's root route. */
    readonly path: string;
}

/** Every catalog form this app routes to, read for both the routes and the home page menu. */
export const formRoutes: ReadonlyArray<IFormRoute> = [
    { identity: { name: "Demo Citation", version: "1.0" }, path: "demo-forms/citation" },
    { identity: { name: "Demo Crash Report", version: "2026-10" }, path: "demo-forms/crash" },
    { identity: { name: "Demo Warning", version: "1.0" }, path: "demo-forms/warning" },
    { identity: { name: "SC Form 432 - Public Contact / Warning", version: "1.0" }, path: "sc/432" },
    { identity: { name: "S438 Citation", version: "1.0" }, path: "sc/s438" },
    { identity: { name: "SC TR-310 - Traffic Collision Report", version: "1.0" }, path: "sc/tr310" }
];

/** A catalog form deliberately left off `formRoutes`, with why -- so the home page can say so instead of treating it as a gap. */
export interface IDisabledForm {
    readonly name: string;
    readonly reason: string;
}

/** Forms with no route on purpose, not because a route was forgotten. */
export const disabledForms: ReadonlyArray<IDisabledForm> = [
    { name: "GA Uniform Traffic Citation", reason: "Under construction" },
    { name: "OKC Parking Violation", reason: "Under construction" },
    { name: "OKC Traffic Citation", reason: "Under construction" }
];

/** Returns the route for the given pathname, which is how the one route component resolves which form it is rendering. */
export function findFormRouteByPath(pathname: string): IFormRoute | undefined {
    const path = pathname.replace(/^\/+/, "").replace(/\/+$/, "");
    return formRoutes.find(route => route.path === path);
}

/** Returns the absolute url for a catalog form's route, if this app routes to it. */
export function getFormRoutePath(name: string): string | undefined {
    const route = formRoutes.find(formRoute => formRoute.identity.name === name);
    return route && `/${route.path}`;
}

/** Returns why a catalog form has no route, if it's deliberately disabled rather than just missing an entry. */
export function getFormDisabledReason(name: string): string | undefined {
    return disabledForms.find(form => form.name === name)?.reason;
}
