import { SandboxModules } from "./sandbox";

/** What code run in main.tsx's place may import: what main.tsx imports, and the JSX runtime its JSX compiles to. Each is the module the page bundles, so the code runs against the same React and the same forms as main.tsx. */
export const modules: SandboxModules = {
    "./demo-data": () => import("./demo-data"),
    "./parent-theme": () => import("./parent-theme"),
    "./preview-theme.scss": () => import("./preview-theme.scss"),
    "@forms/demo-citation": () => import("@forms/demo-citation"),
    "@forms/demo-crash": () => import("@forms/demo-crash"),
    "@forms/demo-warning": () => import("@forms/demo-warning"),
    "@forms/report-editor": () => import("@forms/report-editor"),
    "react": () => import("react"),
    "react-dom/client": () => import("react-dom/client"),
    "react/jsx-runtime": () => import("react/jsx-runtime")
};
