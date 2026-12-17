import React, { useEffect, useState } from "react";
import { useService } from "@common/react";
import { FButton, FIcon, FTooltip } from "@forms/core";

import { IReportEditorOptionProps } from "../../services";
import { IThemeService, Theme } from "../../services/theme";

/** Defines the day/night mode option. This will change the ui report editor to dark or light. */
export const DayNightModeOption = ({ title, tooltipPlacement }: IReportEditorOptionProps): React.JSX.Element => {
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
