import { createElement, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";

import { routes } from "./app";

const container = document.getElementById("root");
if (!container) {
    throw new Error("The sandbox renders into the element with the id 'root' that index.html defines.");
}

// each page loads lazily, the report viewer's setup with the first that needs it (see report-viewer-setup.ts)
createRoot(container).render(createElement(StrictMode, undefined, createElement(RouterProvider, { router: createBrowserRouter(routes) })));
