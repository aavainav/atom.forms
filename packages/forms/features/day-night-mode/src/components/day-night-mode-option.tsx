import React, { useEffect, useState } from "react";
import { useService } from "@common/react";
import { FButton, FIcon, FTooltip, TooltipPlacement } from "@forms/core";

import { IThemeService, Theme } from "../services/theme";

/** What whoever renders the option hands it. */
export interface IDayNightModeOptionProps {
    /** The name the option is offered under, shown as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as whoever renders it lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
}

/** Defines the day/night mode option. This will change the ui report editor to dark or light. */
export const DayNightModeOption = ({ title, tooltipPlacement }: IDayNightModeOptionProps): React.JSX.Element => {
    const themeService = useService<IThemeService>(IThemeService);

    const [theme, setTheme] = useState<Theme>(themeService.theme);

    useEffect(() => {
        const listener = themeService.onThemeChanged(setTheme);
        return () => listener.remove();
    }, [themeService]);

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="day-night-mode-button" variant="light" type="button" onClick={() => themeService.toggleTheme()}>
                <FIcon icon={theme === "dark" ? "sun" : "moon-stars"} />
            </FButton>
        </FTooltip>
    );
};
