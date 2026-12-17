import React from "react";
import { useLocation, useSearchParams } from "react-router";
import { FButton, FIcon, FTooltip } from "@forms/core";
import { IReportEditorOptionProps } from "@forms/report-editor";

import { clearExampleData } from "../example-data";
import { findFormRouteByPath } from "../form-routes";

/** Demo-only option loading the report this host holds, a real load as with `?record=held`; form routes only. */
export const LoadTestDataOption = ({ catalogItem, title, tooltipPlacement }: IReportEditorOptionProps): React.JSX.Element | null => {
    const { pathname } = useLocation();
    const [, setSearchParams] = useSearchParams();

    if (!findFormRouteByPath(pathname)) {
        return null;
    }

    const handleLoad = (): void => {
        // what was saved for the form would be read in place of the held report, so it goes first
        clearExampleData(catalogItem);

        // the nonce reopens the report editor for the same record; a template is dropped so it opens rather than starts
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            next.set("record", "held");
            next.set("load", String(Date.now()));
            next.delete("template");
            return next;
        });
    };

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="load-test-data-button" variant="light" type="button" onClick={handleLoad}>
                <FIcon icon="clipboard-data" />
            </FButton>
        </FTooltip>
    );
};
