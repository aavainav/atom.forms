import { RouteObject } from "react-router";

import { formRoutes } from "../form-routes";
// imported from its own file rather than the barrel, which is lazy loaded -- the fallback is what shows while that loads
import AppLoading from "./components/app-loading";

/** Every route in the sandbox: the root layout with each page beneath it, then the catch-all. */
export const routes: RouteObject[] = [
    {
        path: "/",
        // shown while the first page's lazy routes load; it cannot come from lazy, which is what it waits on
        HydrateFallback: AppLoading,
        lazy: () => import("./components").then(module => ({ Component: module.AppLayout })),
        children: [
            { index: true, lazy: () => import("../home").then(module => ({ Component: module.HomePage })) },
            ...formRoutes.map(({ path }) => ({ path, lazy: () => import("../forms").then(module => ({ Component: module.FormRoutePage })) })),
            // kept alphabetical
            { path: "demo/assistant", lazy: () => import("../demos/assistant").then(module => ({ Component: module.AssistantDemoPage })) },
            { path: "demo/audit", lazy: () => import("../demos/audit").then(module => ({ Component: module.AuditDemoPage })) },
            { path: "demo/child-reports", lazy: () => import("../demos/child-reports").then(module => ({ Component: module.ChildReportsDemoPage })) },
            { path: "demo/dropzone", lazy: () => import("../demos/dropzone").then(module => ({ Component: module.DropzoneDemoPage })) },
            { path: "demo/events", lazy: () => import("../demos/events").then(module => ({ Component: module.EventsDemoPage })) },
            { path: "demo/form-mode", lazy: () => import("../demos/form-mode").then(module => ({ Component: module.FormModeDemoPage })) },
            { path: "demo/form-settings", lazy: () => import("../demos/form-settings").then(module => ({ Component: module.FormSettingsDemoPage })) },
            { path: "demo/host-failures", lazy: () => import("../demos/host-failures").then(module => ({ Component: module.HostFailuresDemoPage })) },
            { path: "demo/layout", lazy: () => import("../demos/layout").then(module => ({ Component: module.LayoutDemoPage })) },
            { path: "demo/migration", lazy: () => import("../demos/migration").then(module => ({ Component: module.MigrationDemoPage })) },
            { path: "demo/preferences", lazy: () => import("../demos/preferences").then(module => ({ Component: module.PreferencesDemoPage })) },
            { path: "demo/presets", lazy: () => import("../demos/presets").then(module => ({ Component: module.PresetsDemoPage })) },
            { path: "demo/review", lazy: () => import("../demos/review").then(module => ({ Component: module.ReviewDemoPage })) },
            { path: "demo/snapshots", lazy: () => import("../demos/snapshots").then(module => ({ Component: module.SnapshotsDemoPage })) },
            { path: "demo/workflow", lazy: () => import("../demos/workflow").then(module => ({ Component: module.WorkflowDemoPage })) }
        ]
    },
    { path: "*", lazy: () => import("./components").then(module => ({ Component: module.NotFound })) }
];
