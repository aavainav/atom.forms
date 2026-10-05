import { createElement, StrictMode } from "react";
import { RouterProvider, RouteObject } from "react-router";

import { IReactConfiguration, ReactModule, ServicesContext } from "@common/react";
import { IReactRouterService, ReactRouterModule } from "@common/react-router";
import { createConfig, IModule, IModuleConfigurator, IModuleInitializer } from "@shrub/core";

// imported from its own file rather than the barrel, which is lazy loaded -- the fallback is what shows while that loads
import AppLoading from "./components/app-loading";

/** The id of the app's root route. A host registers its own routes as children of this one. */
export const appRouteId = "app";

export const IWorkbenchConfiguration = createConfig<IWorkbenchConfiguration>();
export interface IWorkbenchConfiguration {
    /** Registers a route as a child of the app's root route, which is what every route in the app is. */
    registerRoute: (route: RouteObject) => void;
}

/** Hosts a forms app standalone: the React root, the router, and the root and catch-all routes. */
export class WorkbenchModule implements IModule {
    readonly name = "forms-workbench";
    readonly dependencies = [
        ReactModule,
        ReactRouterModule
    ];

    initialize(init: IModuleInitializer): void {
        init.config(IWorkbenchConfiguration).register(({ services }: IModuleConfigurator) => ({
            registerRoute: route => services.get<IReactRouterService>(IReactRouterService).addChildRoute(appRouteId, route)
        }));
    }

    async configure({ config, services, next }: IModuleConfigurator): Promise<void> {
        const routerService = services.get<IReactRouterService>(IReactRouterService);

        // registered before next(), so later modules can add their routes under it
        routerService.addRoute({
            id: appRouteId,
            path: "/",
            // shown while the first page's lazy routes load; it cannot come from lazy, which is what it waits on
            HydrateFallback: AppLoading,
            lazy: () => import("./components").then(module => ({ Component: module.AppLayout }))
        });

        routerService.addRoute({
            id: "not-found",
            path: "*",
            lazy: () => import("./components").then(module => ({ Component: module.NotFound }))
        });

        // allow any registered modules the ability to register their routes before attempting to render.
        await next();

        // created once every module has registered its routes, since the router needs a non-empty list
        routerService.createRouter();

        // the router sits inside the services provider, so routes can use services
        const router = createElement(RouterProvider, { router: routerService.router });
        const servicesProvider = createElement(ServicesContext.Provider, { value: services }, router);
        const app = createElement(StrictMode, undefined, servicesProvider);

        config.get<IReactConfiguration>(IReactConfiguration).render(app);
    }
}
