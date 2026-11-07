import React from "react";
import { Outlet } from "react-router";

/** The app's root route: the routes a host registers render into a column the window's height, which a report viewer fills. */
export default function AppLayout(): React.JSX.Element {
    return (
        <div className="d-flex flex-column min-vh-100">
            <Outlet />
        </div>
    );
}
